use crate::diagnostics::parse_diagnostics;
use crate::job;
use crate::models::{
    CompileRequest, CompileResult, ExecuteRequest, ExecuteResult, ExecutionResult, RunRequest,
};
use sha2::{Digest, Sha256};
use std::path::{Path, PathBuf};
use std::time::{Duration, Instant};
use tempfile::TempDir;
use std::process::Stdio;
use tokio::io::{AsyncRead, AsyncReadExt, AsyncWriteExt};
use tokio::process::{Child, Command};
use tokio_util::sync::CancellationToken;

const MAX_SOURCE_FILES: usize = 32;
const MAX_SOURCE_BYTES: usize = 2_000_000;

pub struct Executor {
    root: PathBuf,
    active: std::sync::Mutex<std::collections::HashMap<String, CancellationToken>>,
}

impl Executor {
    pub fn new(root: impl Into<PathBuf>) -> std::io::Result<Self> {
        let root = root.into();
        std::fs::create_dir_all(root.join("work"))?;
        std::fs::create_dir_all(root.join("cache"))?;
        Ok(Self {
            root,
            active: std::sync::Mutex::new(std::collections::HashMap::new()),
        })
    }

    pub fn cancel(&self, execution_id: &str) -> bool {
        let token = self
            .active
            .lock()
            .map(|map| map.get(execution_id).cloned())
            .unwrap_or(None);
        match token {
            Some(token) => {
                token.cancel();
                true
            }
            None => false,
        }
    }

    fn register(&self, id: &str) -> CancellationToken {
        let token = CancellationToken::new();
        if let Ok(mut map) = self.active.lock() {
            map.insert(id.to_string(), token.clone());
        }
        token
    }

    fn unregister(&self, id: &str) {
        if let Ok(mut map) = self.active.lock() {
            map.remove(id);
        }
    }

    fn cache_path(&self, request: &CompileRequest) -> PathBuf {
        let mut hasher = Sha256::new();
        hasher.update(request.toolchain_path.as_bytes());
        hasher.update(request.standard.as_bytes());
        for arg in &request.args {
            hasher.update(arg.as_bytes());
            hasher.update([0]);
        }
        for source in &request.sources {
            hasher.update(source.path.as_bytes());
            hasher.update(source.content.as_bytes());
            hasher.update([0]);
        }
        let key = format!("{:x}", hasher.finalize());
        let extension = if cfg!(windows) { ".exe" } else { "" };
        self.root.join("cache").join(key).join(format!("program{extension}"))
    }

    fn validate(request: &CompileRequest) -> Result<(), String> {
        if request.sources.is_empty() || request.sources.len() > MAX_SOURCE_FILES {
            return Err("Số source file phải nằm trong khoảng 1..32.".into());
        }
        let total: usize = request.sources.iter().map(|s| s.content.len()).sum();
        if total > MAX_SOURCE_BYTES {
            return Err("Tổng dung lượng source vượt giới hạn 2 MB.".into());
        }
        if !request
            .sources
            .iter()
            .any(|source| source.path == request.entry_path)
        {
            return Err("entryPath không khớp với source file nào.".into());
        }
        if request.language != "cpp" && request.language != "python" {
            return Err("Ngôn ngữ không được hỗ trợ (chỉ cpp hoặc python).".into());
        }
        if request.language == "python" {
            let name = Path::new(&request.entry_path)
                .file_name()
                .map(|n| n.to_string_lossy().to_string())
                .unwrap_or_default();
            if !name.ends_with(".py") {
                return Err("File Python phải có đuôi .py.".into());
            }
        }
        Ok(())
    }

    pub async fn compile_only(&self, request: CompileRequest) -> Result<CompileResult, String> {
        Self::validate(&request)?;
        if request.language == "python" {
            // Python is interpreted: "compile" is a syntax check only.
            return self.python_syntax_check(&request).await;
        }
        let token = self.register(&request.execution_id);
        let work = TempDir::new_in(self.root.join("work")).map_err(|e| e.to_string())?;
        let result = self.compile_into(&request, &work, &token).await;
        self.unregister(&request.execution_id);
        // work dir contains only sources; the executable lives in the cache.
        result
    }

    async fn compile_into(
        &self,
        request: &CompileRequest,
        work: &TempDir,
        token: &CancellationToken,
    ) -> Result<CompileResult, String> {
        for source in &request.sources {
            let safe_name = Path::new(&source.path)
                .file_name()
                .map(|name| name.to_string_lossy().to_string())
                .unwrap_or_else(|| "main.cpp".into());
            tokio::fs::write(work.path().join(safe_name), &source.content)
                .await
                .map_err(|e| format!("Cannot write source: {e}"))?;
        }
        self.compile_into_prepared(request, work, token).await
    }

    async fn compile_into_prepared(
        &self,
        request: &CompileRequest,
        work: &TempDir,
        token: &CancellationToken,
    ) -> Result<CompileResult, String> {
        let started = Instant::now();
        let output = self.cache_path(request);
        let cache_hit = output.is_file();
        let mut result = CompileResult {
            ok: false,
            exit_code: None,
            stdout: String::new(),
            stderr: String::new(),
            diagnostics: Vec::new(),
            duration_ms: 0,
            timed_out: false,
            cancelled: false,
            truncated: false,
            cache_hit,
            executable_path: Some(output.to_string_lossy().to_string()),
        };
        if cache_hit {
            result.ok = true;
            result.exit_code = Some(0);
            result.duration_ms = 0;
            return Ok(result);
        }
        if let Some(parent) = output.parent() {
            std::fs::create_dir_all(parent).map_err(|e| e.to_string())?;
        }
        let safe_entry = Path::new(&request.entry_path)
            .file_name()
            .map(|name| name.to_string_lossy().to_string())
            .unwrap_or_else(|| "main.cpp".into());

        let mut command = Command::new(&request.toolchain_path);
        command
            .args(&request.args)
            .arg(work.path().join(&safe_entry))
            .arg("-o")
            .arg(&output)
            .current_dir(work.path())
            .stdout(Stdio::piped())
            .stderr(Stdio::piped())
            .kill_on_drop(true);
        let child = command.spawn().map_err(|e| format!("Cannot start compiler: {e}"))?;
        let (status, out, err, timed_out, cancelled, truncated) =
            drive_process(child, request.compile_timeout_ms, None, "", token).await?;
        result.exit_code = status;
        result.stdout = out;
        result.stderr = err;
        result.truncated = truncated;
        result.timed_out = timed_out;
        result.cancelled = cancelled;
        result.diagnostics = parse_diagnostics(&result.stderr);
        result.ok = status == Some(0) && !timed_out && !cancelled && output.is_file();
        result.duration_ms = started.elapsed().as_millis() as u64;
        Ok(result)
    }

    pub async fn execute(&self, request: ExecuteRequest) -> Result<ExecuteResult, String> {
        Self::validate(&request.compile)?;
        let token = self.register(&request.compile.execution_id);
        let work = TempDir::new_in(self.root.join("work")).map_err(|e| e.to_string())?;
        // Write sources to work dir (used by both modes).
        for source in &request.compile.sources {
            let safe_name = Path::new(&source.path)
                .file_name()
                .map(|name| name.to_string_lossy().to_string())
                .unwrap_or_else(|| "main".into());
            tokio::fs::write(work.path().join(&safe_name), &source.content)
                .await
                .map_err(|e| format!("Cannot write source: {e}"))?;
        }
        let (compile, run) = if request.compile.language == "python" {
            self.execute_python(&request, &work, &token).await?
        } else {
            let compile = self.compile_into_prepared(&request.compile, &work, &token).await?;
            let run = if compile.ok {
                let executable = compile.executable_path.clone().unwrap_or_default();
                Some(
                    self.run_program(
                        RunRequest {
                            execution_id: request.compile.execution_id.clone(),
                            executable_path: executable,
                            stdin: request.stdin.clone(),
                            timeout_ms: request.compile.timeout_ms,
                            memory_limit_mb: request.memory_limit_mb,
                            output_limit_bytes: request.compile.output_limit_bytes,
                            working_directory: Some(work.path().to_string_lossy().to_string()),
                        },
                        &token,
                    )
                    .await?,
                )
            } else {
                None
            };
            (compile, run)
        };
        self.unregister(&request.compile.execution_id);
        Ok(ExecuteResult { compile, run })
    }

    async fn python_syntax_check(&self, request: &CompileRequest) -> Result<CompileResult, String> {
        let started = Instant::now();
        let work = TempDir::new_in(self.root.join("work")).map_err(|e| e.to_string())?;
        for source in &request.sources {
            let safe_name = Path::new(&source.path)
                .file_name()
                .map(|name| name.to_string_lossy().to_string())
                .unwrap_or_else(|| "main.py".into());
            tokio::fs::write(work.path().join(safe_name), &source.content)
                .await
                .map_err(|e| format!("Cannot write source: {e}"))?;
        }
        let safe_entry = Path::new(&request.entry_path)
            .file_name()
            .map(|name| name.to_string_lossy().to_string())
            .unwrap_or_else(|| "main.py".into());
        let mut command = Command::new(&request.toolchain_path);
        command
            .args(["-I", "-m", "py_compile"])
            .arg(work.path().join(&safe_entry))
            .current_dir(work.path())
            .stdout(Stdio::piped())
            .stderr(Stdio::piped())
            .kill_on_drop(true);
        let child = command.spawn().map_err(|e| format!("Cannot start Python: {e}"))?;
        let token = CancellationToken::new();
        let (status, out, err, timed_out, cancelled, truncated) =
            drive_process(child, request.compile_timeout_ms.min(10_000), None, "", &token).await?;
        let ok = status == Some(0) && !timed_out && !cancelled;
        Ok(CompileResult {
            ok,
            exit_code: status,
            stdout: out,
            stderr: err.clone(),
            diagnostics: parse_python_diagnostics(&err),
            duration_ms: started.elapsed().as_millis() as u64,
            timed_out,
            cancelled,
            truncated,
            cache_hit: false,
            executable_path: Some(request.toolchain_path.clone()),
        })
    }

    async fn execute_python(
        &self,
        request: &ExecuteRequest,
        work: &TempDir,
        token: &CancellationToken,
    ) -> Result<(CompileResult, Option<ExecutionResult>), String> {
        let started = Instant::now();
        let safe_entry = Path::new(&request.compile.entry_path)
            .file_name()
            .map(|name| name.to_string_lossy().to_string())
            .unwrap_or_else(|| "main.py".into());
        let entry = work.path().join(&safe_entry);

        // Syntax check first (gives CE instead of RE for syntax errors).
        let mut check = Command::new(&request.compile.toolchain_path);
        check
            .args(["-I", "-m", "py_compile"])
            .arg(&entry)
            .current_dir(work.path())
            .stdout(Stdio::piped())
            .stderr(Stdio::piped())
            .kill_on_drop(true);
        let check_child = check.spawn().map_err(|e| format!("Cannot start Python: {e}"))?;
        let (c_status, c_out, c_err, c_timed, c_cancel, c_trunc) =
            drive_process(check_child, request.compile.compile_timeout_ms.min(10_000), None, "", token).await?;
        let compile = CompileResult {
            ok: c_status == Some(0) && !c_timed && !c_cancel,
            exit_code: c_status,
            stdout: c_out,
            stderr: c_err.clone(),
            diagnostics: parse_python_diagnostics(&c_err),
            duration_ms: started.elapsed().as_millis() as u64,
            timed_out: c_timed,
            cancelled: c_cancel,
            truncated: c_trunc,
            cache_hit: false,
            executable_path: Some(request.compile.toolchain_path.clone()),
        };
        if !compile.ok {
            return Ok((compile, None));
        }

        // Run
        let mut run_cmd = Command::new(&request.compile.toolchain_path);
        run_cmd
            .args(["-I"])
            .arg(&entry)
            .current_dir(work.path())
            .stdin(Stdio::piped())
            .stdout(Stdio::piped())
            .stderr(Stdio::piped())
            .kill_on_drop(true);
        let mut child = run_cmd.spawn().map_err(|e| format!("Cannot start Python: {e}"))?;
        let pid = child.id().ok_or_else(|| "Process exited before it could be tracked".to_string())?;
        let guard = job::assign(pid, request.memory_limit_mb).ok();
        if let Some(mut stdin) = child.stdin.take() {
            let input = request.stdin.clone();
            tokio::spawn(async move {
                let _ = stdin.write_all(input.as_bytes()).await;
                let _ = stdin.shutdown().await;
            });
        }
        let stdout = child.stdout.take().unwrap();
        let stderr = child.stderr.take().unwrap();
        let limit = request.compile.output_limit_bytes;
        let out_task = tokio::spawn(read_limited(stdout, limit));
        let err_task = tokio::spawn(read_limited(stderr, limit));
        let (status, timed_out, cancelled) = {
            tokio::select! {
                status = child.wait() => (status.ok().map(|s| s.code().unwrap_or(-1)), false, false),
                _ = tokio::time::sleep(Duration::from_millis(request.compile.timeout_ms)) => {
                    let _ = child.start_kill();
                    (child.wait().await.ok().map(|s| s.code().unwrap_or(-1)), true, false)
                }
                _ = token.cancelled() => {
                    let _ = child.start_kill();
                    (child.wait().await.ok().map(|s| s.code().unwrap_or(-1)), false, true)
                }
            }
        };
        drop(guard);
        let (out, truncated_out) = out_task.await.map_err(|e| e.to_string())?;
        let (err, truncated_err) = err_task.await.map_err(|e| e.to_string())?;
        let run = ExecutionResult {
            ok: status == Some(0) && !timed_out && !cancelled,
            exit_code: status,
            stdout: out,
            stderr: err,
            duration_ms: started.elapsed().as_millis() as u64,
            timed_out,
            cancelled,
            truncated: truncated_out || truncated_err,
        };
        Ok((compile, Some(run)))
    }

    async fn run_program(
        &self,
        request: RunRequest,
        token: &CancellationToken,
    ) -> Result<ExecutionResult, String> {
        let started = Instant::now();
        let mut command = Command::new(&request.executable_path);
        command
            .stdin(Stdio::piped())
            .stdout(Stdio::piped())
            .stderr(Stdio::piped())
            .kill_on_drop(true);
        if let Some(dir) = &request.working_directory {
            command.current_dir(dir);
        }
        let mut child = command.spawn().map_err(|e| format!("Cannot start program: {e}"))?;
        let pid = child.id().ok_or_else(|| "Process exited before it could be tracked".to_string())?;
        let guard = job::assign(pid, request.memory_limit_mb).ok();
        if let Some(mut stdin) = child.stdin.take() {
            let input = request.stdin.clone();
            tokio::spawn(async move {
                let _ = stdin.write_all(input.as_bytes()).await;
                let _ = stdin.shutdown().await;
            });
        }
        let stdout = child.stdout.take().unwrap();
        let stderr = child.stderr.take().unwrap();
        let limit = request.output_limit_bytes;
        let out_task = tokio::spawn(read_limited(stdout, limit));
        let err_task = tokio::spawn(read_limited(stderr, limit));

        let (status, timed_out, cancelled) = {
            tokio::select! {
                status = child.wait() => (status.ok().map(|s| s.code().unwrap_or(-1)), false, false),
                _ = tokio::time::sleep(Duration::from_millis(request.timeout_ms)) => {
                    let _ = child.start_kill();
                    (child.wait().await.ok().map(|s| s.code().unwrap_or(-1)), true, false)
                }
                _ = token.cancelled() => {
                    let _ = child.start_kill();
                    (child.wait().await.ok().map(|s| s.code().unwrap_or(-1)), false, true)
                }
            }
        };
        drop(guard);
        let (out, truncated_out) = out_task.await.map_err(|e| e.to_string())?;
        let (err, truncated_err) = err_task.await.map_err(|e| e.to_string())?;
        Ok(ExecutionResult {
            ok: status == Some(0) && !timed_out && !cancelled,
            exit_code: status,
            stdout: out,
            stderr: err,
            duration_ms: started.elapsed().as_millis() as u64,
            timed_out,
            cancelled,
            truncated: truncated_out || truncated_err,
        })
    }
}

fn parse_python_diagnostics(stderr: &str) -> Vec<crate::models::Diagnostic> {
    // Best-effort: capture "File \"...\", line N" and the final SyntaxError/NameError line.
    let mut results = Vec::new();
    let mut last_file = String::new();
    let mut last_line: u32 = 0;
    for line in stderr.lines() {
        let trimmed = line.trim();
        if let Some(rest) = trimmed.strip_prefix("File \"") {
            if let Some(end) = rest.find('"') {
                last_file = rest[..end].to_string();
                if let Some(lp) = rest.find(", line ") {
                    let num = &rest[lp + 7..];
                    let num: String = num.chars().take_while(|c| c.is_ascii_digit()).collect();
                    last_line = num.parse().unwrap_or(0);
                }
            }
        } else if trimmed.contains("Error") || trimmed.contains("Exception") {
            results.push(crate::models::Diagnostic {
                severity: "error".into(),
                file: if last_file.is_empty() { "main.py".into() } else { last_file.clone() },
                line: last_line,
                column: 1,
                message: trimmed.to_string(),
                raw: trimmed.to_string(),
            });
        }
    }
    // Fallback: if nothing parsed but stderr not empty, surface one diagnostic.
    if results.is_empty() && !stderr.trim().is_empty() {
        let msg = stderr.lines().last().unwrap_or("Python error").trim().to_string();
        results.push(crate::models::Diagnostic {
            severity: "error".into(),
            file: "main.py".into(),
            line: 0,
            column: 0,
            message: msg.clone(),
            raw: msg,
        });
    }
    results
}

async fn read_limited<R: AsyncRead + Unpin>(mut reader: R, limit: usize) -> (String, bool) {
    let mut buffer = [0u8; 8192];
    let mut text = Vec::new();
    let mut truncated = false;
    loop {
        match reader.read(&mut buffer).await {
            Ok(0) => break,
            Ok(n) => {
                if text.len() + n <= limit {
                    text.extend_from_slice(&buffer[..n]);
                } else {
                    let remaining = limit.saturating_sub(text.len());
                    text.extend_from_slice(&buffer[..remaining]);
                    truncated = true;
                }
            }
            Err(_) => break,
        }
    }
    (String::from_utf8_lossy(&text).to_string(), truncated)
}

/// Compile + run with one timeout/cancellation token, used by the compiler subprocess too.
#[allow(dead_code)]
async fn drive_process(
    child: Child,
    timeout_ms: u64,
    stdin: Option<String>,
    _memory_hint: &str,
    token: &CancellationToken,
) -> Result<(Option<i32>, String, String, bool, bool, bool), String> {
    let mut child = child;
    let pid = child.id();
    let guard = pid.and_then(|pid| job::assign(pid, None).ok());
    if let (Some(mut writer), Some(input)) = (child.stdin.take(), stdin) {
        tokio::spawn(async move {
            let _ = writer.write_all(input.as_bytes()).await;
            let _ = writer.shutdown().await;
        });
    }
    let stdout = child.stdout.take().unwrap();
    let stderr = child.stderr.take().unwrap();
    let out_task = tokio::spawn(read_limited(stdout, 1_000_000));
    let err_task = tokio::spawn(read_limited(stderr, 1_000_000));
    let (status, timed_out, cancelled) = tokio::select! {
        status = child.wait() => (status.ok().map(|s| s.code().unwrap_or(-1)), false, false),
        _ = tokio::time::sleep(Duration::from_millis(timeout_ms)) => {
            let _ = child.start_kill();
            (child.wait().await.ok().map(|s| s.code().unwrap_or(-1)), true, false)
        }
        _ = token.cancelled() => {
            let _ = child.start_kill();
            (child.wait().await.ok().map(|s| s.code().unwrap_or(-1)), false, true)
        }
    };
    drop(guard);
    let (out, out_truncated) = out_task.await.map_err(|e| e.to_string())?;
    let (err, err_truncated) = err_task.await.map_err(|e| e.to_string())?;
    Ok((
        status,
        out,
        err,
        timed_out,
        cancelled,
        out_truncated || err_truncated,
    ))
}
