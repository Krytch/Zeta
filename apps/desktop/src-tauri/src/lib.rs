#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use native_core::models::{
    CompilerProfile, ExecuteRequest, ExecuteResult, ToolchainInfo,
};
use native_core::{Database, Executor};
use serde_json::{json, Value};
use std::path::PathBuf;
use std::sync::{Mutex, MutexGuard};
use tauri::{Manager, State};

struct AppState {
    db: Mutex<Database>,
    executor: Executor,
    data_dir: PathBuf,
    storage_mode: String,
}

fn db(state: &AppState) -> Result<MutexGuard<'_, Database>, String> {
    state.db.lock().map_err(|e| format!("Database lock poisoned: {e}"))
}

fn policy_for(entity_type: &str) -> &'static str {
    match entity_type {
        "settings" => "field-level-lww",
        "progress" => "merge-progress-events",
        "submission" => "immutable",
        "curriculum" => "server-authoritative",
        _ => "versioned-conflict",
    }
}

fn enqueue(
    db: &Database,
    entity_id: &str,
    entity_type: &str,
    op_type: &str,
    payload: Value,
    version: i64,
) -> Result<(), String> {
    let id = format!("op_{}", native_core::database::normalize(&format!(
        "{entity_id}{version}{op_type}{}",
        chrono_stamp()
    )));
    db.enqueue_outbox(
        &id,
        entity_id,
        entity_type,
        op_type,
        &payload.to_string(),
        policy_for(entity_type),
        &format!("{entity_id}:{version}:{op_type}"),
        version,
    )
}

fn chrono_stamp() -> String {
    use std::time::{SystemTime, UNIX_EPOCH};
    let millis = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_millis();
    format!("{millis:x}")
}

#[tauri::command]
fn storage_info(state: State<'_, AppState>) -> Value {
    json!({
        "mode": state.storage_mode,
        "dataDir": state.data_dir.to_string_lossy(),
        "database": state.data_dir.join("learning-platform.db").to_string_lossy(),
        "portable": state.storage_mode == "portable",
    })
}

#[tauri::command]
fn detect_toolchains(configured_paths: Vec<String>) -> Vec<ToolchainInfo> {
    let configured = configured_paths.into_iter().collect();
    native_core::toolchain::detect_toolchains(&configured)
}

#[tauri::command]
fn compiler_profiles() -> Vec<CompilerProfile> {
    native_core::profiles::compiler_profiles().to_vec()
}

#[tauri::command]
fn get_setting(state: State<'_, AppState>, key: String) -> Result<Option<String>, String> {
    db(&state)?.get_setting(&key)
}

#[tauri::command]
fn set_setting(state: State<'_, AppState>, key: String, value: String) -> Result<i64, String> {
    let mut connection = db(&state)?;
    let version = connection.set_setting(&key, &value)?;
    enqueue(
        &connection,
        &key,
        "settings",
        "update",
        json!({ "key": key, "value": value }),
        version,
    )?;
    Ok(version)
}

#[tauri::command]
fn list_projects(state: State<'_, AppState>) -> Result<Vec<String>, String> {
    db(&state)?.list_projects()
}

#[tauri::command]
fn save_project(
    state: State<'_, AppState>,
    id: String,
    name: String,
    files_json: String,
    active_file: String,
    profile_id: String,
) -> Result<i64, String> {
    let mut connection = db(&state)?;
    let version = connection.save_project(&id, &name, &files_json, &active_file, &profile_id)?;
    enqueue(
        &connection,
        &id,
        "project",
        "update",
        json!({ "name": name, "version": version }),
        version,
    )?;
    Ok(version)
}

#[tauri::command]
fn list_notes(state: State<'_, AppState>) -> Result<Vec<String>, String> {
    db(&state)?.list_notes()
}

#[tauri::command]
fn create_note(
    state: State<'_, AppState>,
    id: String,
    entity_id: String,
    title: String,
    body: String,
) -> Result<i64, String> {
    let connection = db(&state)?;
    let version = connection.create_note(&id, &entity_id, &title, &body)?;
    enqueue(
        &connection,
        &id,
        "note",
        "create",
        json!({ "title": title, "body": body }),
        version,
    )?;
    Ok(version)
}

#[tauri::command]
fn update_note(
    state: State<'_, AppState>,
    id: String,
    title: String,
    body: String,
) -> Result<i64, String> {
    let mut connection = db(&state)?;
    let version = connection.update_note(&id, &title, &body)?;
    enqueue(
        &connection,
        &id,
        "note",
        "update",
        json!({ "title": title, "body": body }),
        version,
    )?;
    Ok(version)
}

#[tauri::command]
fn search_notes(state: State<'_, AppState>, query: String) -> Result<Vec<String>, String> {
    db(&state)?.search_notes(&query)
}

#[tauri::command]
fn search_curriculum(state: State<'_, AppState>, query: String) -> Result<Vec<String>, String> {
    db(&state)?.search_curriculum(&query)
}

#[tauri::command]
fn seed_curriculum(
    state: State<'_, AppState>,
    lessons: Vec<Value>,
    edges: Vec<Value>,
) -> Result<usize, String> {
    let connection = db(&state)?;
    for lesson in &lessons {
        let id = lesson["id"].as_str().unwrap_or_default();
        if id.is_empty() {
            continue;
        }
        connection.upsert_curriculum_item(
            id,
            lesson["kind"].as_str().unwrap_or("algorithm"),
            lesson["moduleId"].as_str(),
            lesson["titleVi"].as_str().unwrap_or(id),
            lesson["summaryVi"].as_str().unwrap_or(""),
            &lesson.to_string(),
            lesson["version"].as_i64().unwrap_or(1),
            "bundled-seed",
        )?;
    }
    for edge in &edges {
        connection.upsert_dependency_edge(
            edge["fromId"].as_str().unwrap_or_default(),
            edge["toId"].as_str().unwrap_or_default(),
            edge["kind"].as_str().unwrap_or("recommended"),
            edge["noteVi"].as_str(),
        )?;
    }
    Ok(lessons.len())
}

#[tauri::command]
fn save_test_collection(
    state: State<'_, AppState>,
    id: String,
    name: String,
    cases_json: String,
) -> Result<(), String> {
    db(&state)?.save_test_collection(&id, &name, &cases_json)
}

#[tauri::command]
fn list_test_collections(state: State<'_, AppState>) -> Result<Vec<String>, String> {
    db(&state)?.list_test_collections()
}

#[tauri::command]
fn add_progress_event(
    state: State<'_, AppState>,
    id: String,
    entity_id: String,
    event_type: String,
    payload_json: String,
) -> Result<(), String> {
    let connection = db(&state)?;
    connection.add_progress_event(&id, &entity_id, &event_type, &payload_json)?;
    enqueue(
        &connection,
        &entity_id,
        "progress",
        "create",
        json!({ "eventType": event_type, "payload": serde_json::from_str::<Value>(&payload_json).unwrap_or(Value::Null) }),
        1,
    )
}

#[tauri::command]
fn progress_events(state: State<'_, AppState>, entity_id: String) -> Result<Vec<String>, String> {
    db(&state)?.progress_events(&entity_id)
}

#[tauri::command]
fn all_progress_events(state: State<'_, AppState>) -> Result<Vec<String>, String> {
    db(&state)?.all_progress_events(1000)
}

#[tauri::command]
fn sync_status(state: State<'_, AppState>) -> Result<Value, String> {
    let connection = db(&state)?;
    let (pending, conflict, failed) = connection.outbox_counts()?;
    let last = connection.get_sync_state("lastSuccessfulSync")?;
    let status = if failed > 0 {
        "failed"
    } else if conflict > 0 {
        "conflict"
    } else if pending > 0 {
        "pending"
    } else {
        "synced"
    };
    Ok(json!({
        "deviceId": connection.get_setting("deviceId")?.unwrap_or_else(|| "local-device".to_string()),
        "status": status,
        "pending": pending,
        "conflict": conflict,
        "failed": failed,
        "pendingCount": pending,
        "conflictCount": conflict,
        "failedCount": failed,
        "lastSuccessfulSync": last,
        "cloudProvider": "firebase",
    }))
}

#[tauri::command]
fn due_outbox(state: State<'_, AppState>, now: String) -> Result<Vec<String>, String> {
    db(&state)?.due_outbox(&now)
}

#[tauri::command]
fn all_outbox(state: State<'_, AppState>) -> Result<Vec<String>, String> {
    db(&state)?.all_outbox()
}

#[tauri::command]
fn set_sync_state(state: State<'_, AppState>, key: String, value: String) -> Result<(), String> {
    db(&state)?.set_sync_state(&key, &value)
}

#[tauri::command]
#[allow(clippy::too_many_arguments)]
fn save_submission(
    state: State<'_, AppState>,
    id: String,
    problem_id: String,
    source: String,
    verdict: String,
    environment: String,
    stdout: String,
    stderr: String,
    exit_code: Option<i32>,
    duration_ms: u64,
) -> Result<(), String> {
    let connection = db(&state)?;
    connection.save_submission(
        &id,
        &problem_id,
        &source,
        &verdict,
        &environment,
        &stdout,
        &stderr,
        exit_code,
        duration_ms,
    )?;
    enqueue(
        &connection,
        &id,
        "submission",
        "create",
        json!({ "problemId": problem_id, "verdict": verdict }),
        1,
    )
}

#[tauri::command]
fn update_outbox(
    state: State<'_, AppState>,
    id: String,
    status: String,
    last_error: Option<String>,
    retry_count: i64,
    next_attempt_at: Option<String>,
) -> Result<(), String> {
    db(&state)?.update_outbox(
        &id,
        &status,
        last_error.as_deref(),
        retry_count,
        next_attempt_at.as_deref(),
    )
}

#[tauri::command]
#[allow(clippy::too_many_arguments)]
fn replace_outbox(
    state: State<'_, AppState>,
    id: String,
    payload_json: String,
    policy: String,
    idempotency_key: String,
    version: i64,
    status: String,
    last_error: Option<String>,
    retry_count: i64,
    next_attempt_at: Option<String>,
) -> Result<(), String> {
    db(&state)?.replace_outbox(
        &id,
        &payload_json,
        &policy,
        &idempotency_key,
        version,
        &status,
        last_error.as_deref(),
        retry_count,
        next_attempt_at.as_deref(),
    )
}

#[tauri::command]
fn remove_outbox(state: State<'_, AppState>, id: String) -> Result<(), String> {
    db(&state)?.remove_outbox(&id)
}

#[tauri::command]
fn backup_database(state: State<'_, AppState>, path: String) -> Result<(), String> {
    db(&state)?.backup_to(&PathBuf::from(path))
}

#[tauri::command]
fn open_external_url(url: String) -> Result<(), String> {
    let trimmed = url.trim();
    let parsed = trimmed.to_lowercase();
    if !(parsed.starts_with("https://") || parsed.starts_with("http://")) {
        return Err("Only http/https URLs are allowed".to_string());
    }
    #[cfg(target_os = "windows")]
    {
        std::process::Command::new("cmd")
            .args(["/C", "start", "", trimmed])
            .spawn()
            .map_err(|e| format!("Failed to open URL: {e}"))?;
        return Ok(());
    }
    #[cfg(target_os = "macos")]
    {
        std::process::Command::new("open")
            .arg(trimmed)
            .spawn()
            .map_err(|e| format!("Failed to open URL: {e}"))?;
        return Ok(());
    }
    #[cfg(all(not(target_os = "windows"), not(target_os = "macos")))]
    {
        std::process::Command::new("xdg-open")
            .arg(trimmed)
            .spawn()
            .map_err(|e| format!("Failed to open URL: {e}"))?;
        return Ok(());
    }
}

#[tauri::command]
async fn execute_code(
    state: State<'_, AppState>,
    request: ExecuteRequest,
) -> Result<ExecuteResult, String> {
    state.executor.execute(request).await
}

#[tauri::command]
fn cancel_execution(state: State<'_, AppState>, execution_id: String) -> bool {
    state.executor.cancel(&execution_id)
}

pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            let exe_dir = std::env::current_exe()
                .ok()
                .and_then(|path| path.parent().map(PathBuf::from));
            let portable = exe_dir
                .as_ref()
                .map(|dir| dir.join("portable-mode").exists())
                .unwrap_or(false);
            let root = if portable {
                exe_dir
                    .clone()
                    .map(|dir| dir.join("data"))
                    .ok_or_else(|| std::io::Error::other("cannot resolve portable data directory"))?
            } else {
                app.path()
                    .app_data_dir()
                    .map_err(|e| std::io::Error::other(e.to_string()))?
            };
            std::fs::create_dir_all(&root)?;
            let database = Database::open(&root.join("learning-platform.db"))
                .map_err(std::io::Error::other)?;
            let executor = Executor::new(root.join("execution")).map_err(std::io::Error::other)?;
            let mode = if portable { "portable" } else { "installed" };
            app.manage(AppState {
                db: Mutex::new(database),
                executor,
                data_dir: root,
                storage_mode: mode.to_string(),
            });
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            storage_info,
            detect_toolchains,
            compiler_profiles,
            get_setting,
            set_setting,
            list_projects,
            save_project,
            list_notes,
            create_note,
            update_note,
            search_notes,
            search_curriculum,
            seed_curriculum,
            save_test_collection,
            list_test_collections,
            add_progress_event,
            progress_events,
            all_progress_events,
            sync_status,
            due_outbox,
            all_outbox,
            set_sync_state,
            save_submission,
            update_outbox,
            replace_outbox,
            remove_outbox,
            backup_database,
            open_external_url,
            execute_code,
            cancel_execution,
        ])
        .run(tauri::generate_context!())
        .expect("failed to start CP Learning Studio");
}
