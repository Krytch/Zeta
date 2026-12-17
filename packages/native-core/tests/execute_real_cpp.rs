use native_core::models::{CompileRequest, ExecuteRequest, SourceFile};
use native_core::{toolchain, Executor};
use std::time::Instant;

fn gpp_path() -> String {
    toolchain::find_on_path("g++")
        .expect("g++ is required for this integration test")
        .to_string_lossy()
        .to_string()
}

fn request(
    id: &str,
    source: &str,
    stdin: &str,
) -> ExecuteRequest {
    ExecuteRequest {
        compile: CompileRequest {
            execution_id: id.to_string(),
            project_id: "project_test".to_string(),
            toolchain_path: gpp_path(),
            standard: "c++17".to_string(),
            args: native_core::profiles::build_args("learning", "c++17", &[], ""),
            sources: vec![SourceFile {
                path: "main.cpp".to_string(),
                content: source.to_string(),
            }],
            entry_path: "main.cpp".to_string(),
            timeout_ms: 10_000,
            compile_timeout_ms: 30_000,
            output_limit_bytes: 100_000,
            language: "cpp".to_string(),
        },
        stdin: stdin.to_string(),
        memory_limit_mb: Some(256),
    }
}

#[tokio::test]
async fn compiles_and_runs_real_cpp17_code() {
    let dir = tempfile::tempdir().unwrap();
    let executor = Executor::new(dir.path().join("engine")).unwrap();
    let result = executor
        .execute(request(
            "ok_1",
            "#include <bits/stdc++.h>\nint main(){ long long a,b; std::cin>>a>>b; std::cout<<a+b<<'\\n'; }\n",
            "10 32\n",
        ))
        .await
        .unwrap();
    assert!(result.compile.ok, "compile failed: {}", result.compile.stderr);
    let run = result.run.expect("run result");
    assert!(run.ok, "run failed: {}", run.stderr);
    assert_eq!(run.stdout.trim(), "42");
}

#[tokio::test]
async fn reports_real_compiler_diagnostics_without_running() {
    let dir = tempfile::tempdir().unwrap();
    let executor = Executor::new(dir.path().join("engine")).unwrap();
    let result = executor
        .execute(request(
            "bad_1",
            "int main(){ undefined_symbol x; }\n",
            "",
        ))
        .await
        .unwrap();
    assert!(!result.compile.ok);
    assert!(result.run.is_none());
    assert!(
        result.compile.diagnostics.iter().any(|d| d.severity == "error"),
        "expected parsed diagnostic, got: {}",
        result.compile.stderr
    );
}

#[tokio::test]
async fn timeout_stops_infinite_loop_and_reports_it() {
    let dir = tempfile::tempdir().unwrap();
    let executor = Executor::new(dir.path().join("engine")).unwrap();
    let mut req = request("loop_1", "int main(){ while(true){} }\n", "");
    req.compile.timeout_ms = 300;
    let result = executor.execute(req).await.unwrap();
    assert!(result.compile.ok);
    let run = result.run.unwrap();
    assert!(run.timed_out);
    assert!(!run.ok);
}

#[tokio::test]
async fn cancellation_stops_a_running_program() {
    let dir = tempfile::tempdir().unwrap();
    let executor = std::sync::Arc::new(Executor::new(dir.path().join("engine")).unwrap());
    let mut req = request("cancel_1", "int main(){ while(true){} }\n", "");
    req.compile.timeout_ms = 10_000;
    // Warm the compile cache so cancellation deterministically lands in the run phase.
    executor.compile_only(req.compile.clone()).await.unwrap();
    let spawned = executor.clone();
    let task = tokio::spawn(async move { spawned.execute(req).await.unwrap() });
    tokio::time::sleep(std::time::Duration::from_millis(200)).await;
    let started = Instant::now();
    while started.elapsed() < std::time::Duration::from_secs(5) {
        if executor.cancel("cancel_1") {
            break;
        }
        tokio::time::sleep(std::time::Duration::from_millis(20)).await;
    }
    let result = tokio::time::timeout(std::time::Duration::from_secs(5), task)
        .await
        .expect("cancelled execution must finish")
        .unwrap();
    let run = result.run.expect("run result");
    assert!(run.cancelled || run.timed_out);
}

#[tokio::test]
async fn repeated_compile_uses_cache() {
    let dir = tempfile::tempdir().unwrap();
    let executor = Executor::new(dir.path().join("engine")).unwrap();
    let source = "#include <iostream>\nint main(){ std::cout<<7; }\n";
    let first = executor.compile_only(request("cache_1", source, "").compile).await.unwrap();
    assert!(first.ok);
    assert!(!first.cache_hit);
    let second = executor.compile_only(request("cache_2", source, "").compile).await.unwrap();
    assert!(second.ok);
    assert!(second.cache_hit);
}
