use serde::{Deserialize, Serialize};

fn default_compile_timeout_ms() -> u64 {
    30_000
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct ToolchainInfo {
    pub kind: String,
    pub name: String,
    pub version: String,
    pub path: String,
    pub available: bool,
    pub compatible: bool,
    pub configured: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub note: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct CompilerProfile {
    pub id: String,
    pub label: String,
    pub label_vi: String,
    pub description_vi: String,
    pub standard: String,
    pub args: Vec<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub note_vi: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ToolchainConfig {
    pub compiler_path: String,
    #[serde(default)]
    pub debugger_path: Option<String>,
    pub profile_id: String,
    pub standard: String,
    #[serde(default)]
    pub extra_args: Vec<String>,
    #[serde(default)]
    pub custom_flags: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SourceFile {
    pub path: String,
    pub content: String,
}

fn default_language() -> String {
    "cpp".into()
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CompileRequest {
    pub execution_id: String,
    pub project_id: String,
    pub toolchain_path: String,
    pub standard: String,
    pub args: Vec<String>,
    pub sources: Vec<SourceFile>,
    pub entry_path: String,
    /// Wall-clock limit for the compiled program.
    pub timeout_ms: u64,
    #[serde(default = "default_compile_timeout_ms")]
    pub compile_timeout_ms: u64,
    pub output_limit_bytes: usize,
    /// "cpp" (default) compiles then runs; "python" runs the interpreter directly.
    #[serde(default = "default_language")]
    pub language: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Diagnostic {
    pub severity: String,
    pub file: String,
    pub line: u32,
    pub column: u32,
    pub message: String,
    pub raw: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CompileResult {
    pub ok: bool,
    pub exit_code: Option<i32>,
    pub stdout: String,
    pub stderr: String,
    pub diagnostics: Vec<Diagnostic>,
    pub duration_ms: u64,
    pub timed_out: bool,
    pub cancelled: bool,
    pub truncated: bool,
    pub cache_hit: bool,
    pub executable_path: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RunRequest {
    pub execution_id: String,
    pub executable_path: String,
    #[serde(default)]
    pub stdin: String,
    pub timeout_ms: u64,
    #[serde(default)]
    pub memory_limit_mb: Option<u64>,
    pub output_limit_bytes: usize,
    #[serde(default)]
    pub working_directory: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ExecutionResult {
    pub ok: bool,
    pub exit_code: Option<i32>,
    pub stdout: String,
    pub stderr: String,
    pub duration_ms: u64,
    pub timed_out: bool,
    pub cancelled: bool,
    pub truncated: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ExecuteRequest {
    #[serde(flatten)]
    pub compile: CompileRequest,
    pub stdin: String,
    #[serde(default)]
    pub memory_limit_mb: Option<u64>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ExecuteResult {
    pub compile: CompileResult,
    pub run: Option<ExecutionResult>,
}
