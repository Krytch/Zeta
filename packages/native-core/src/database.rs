use chrono::Utc;
use rusqlite::{params, Connection, OptionalExtension};
use serde_json::Value;
use std::path::Path;
use unicode_normalization::UnicodeNormalization;

const MIGRATIONS: &[(&str, &str)] = &[
    ("0001_init.sql", include_str!("../../database/migrations/0001_init.sql")),
    ("0002_fts.sql", include_str!("../../database/migrations/0002_fts.sql")),
];

pub struct Database {
    conn: Connection,
}

impl Database {
    pub fn open(path: &Path) -> Result<Self, String> {
        if let Some(parent) = path.parent() {
            std::fs::create_dir_all(parent).map_err(|e| e.to_string())?;
        }
        let conn = Connection::open(path).map_err(|e| format!("Cannot open SQLite: {e}"))?;
        conn.execute_batch("PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;")
            .map_err(|e| e.to_string())?;
        let mut db = Self { conn };
        db.apply_migrations()?;
        Ok(db)
    }

    pub fn in_memory() -> Result<Self, String> {
        let conn = Connection::open_in_memory().map_err(|e| e.to_string())?;
        conn.execute_batch("PRAGMA foreign_keys=ON;")
            .map_err(|e| e.to_string())?;
        let mut db = Self { conn };
        db.apply_migrations()?;
        Ok(db)
    }

    fn apply_migrations(&mut self) -> Result<(), String> {
        self.conn
            .execute_batch("CREATE TABLE IF NOT EXISTS schema_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL)")
            .map_err(|e| e.to_string())?;
        for (name, sql) in MIGRATIONS {
            let key = format!("migration:{name}");
            let applied: Option<String> = self
                .conn
                .query_row("SELECT value FROM schema_meta WHERE key = ?1", [&key], |row| row.get(0))
                .optional()
                .map_err(|e| e.to_string())?;
            if applied.is_some() {
                continue;
            }
            let tx = self.conn.transaction().map_err(|e| e.to_string())?;
            tx.execute_batch(sql).map_err(|e| e.to_string())?;
            tx.execute(
                "INSERT INTO schema_meta(key, value) VALUES (?1, ?2)",
                params![key, Utc::now().to_rfc3339()],
            )
            .map_err(|e| e.to_string())?;
            tx.commit().map_err(|e| e.to_string())?;
        }
        Ok(())
    }

    pub fn backup_to(&self, path: &Path) -> Result<(), String> {
        let target = path.to_string_lossy().replace('\'', "''");
        self.conn
            .execute_batch(&format!("VACUUM INTO '{target}'"))
            .map_err(|e| e.to_string())
    }

    pub fn get_setting(&self, key: &str) -> Result<Option<String>, String> {
        self.conn
            .query_row("SELECT value FROM settings WHERE key = ?1", [key], |row| row.get(0))
            .optional()
            .map_err(|e| e.to_string())
    }

    pub fn set_setting(&mut self, key: &str, value: &str) -> Result<i64, String> {
        let now = Utc::now().to_rfc3339();
        let tx = self.conn.transaction().map_err(|e| e.to_string())?;
        let old: i64 = tx
            .query_row("SELECT version FROM settings WHERE key = ?1", [key], |row| row.get(0))
            .optional()
            .map_err(|e| e.to_string())?
            .unwrap_or(0);
        let version = old + 1;
        tx.execute(
            "INSERT INTO settings(key, value, version, updated_at) VALUES (?1, ?2, ?3, ?4)
             ON CONFLICT(key) DO UPDATE SET value=excluded.value, version=excluded.version, updated_at=excluded.updated_at",
            params![key, value, version, now],
        )
        .map_err(|e| e.to_string())?;
        if let Ok(parsed) = serde_json::from_str::<Value>(value) {
            if let Some(object) = parsed.as_object() {
                for field in object.keys() {
                    tx.execute(
                        "INSERT INTO settings_field_versions(key, field, version, updated_at) VALUES (?1, ?2, ?3, ?4)
                         ON CONFLICT(key, field) DO UPDATE SET version=excluded.version, updated_at=excluded.updated_at",
                        params![key, field, version, now],
                    )
                    .map_err(|e| e.to_string())?;
                }
            }
        }
        tx.commit().map_err(|e| e.to_string())?;
        Ok(version)
    }

    pub fn field_versions(&self, key: &str) -> Result<Vec<(String, i64, String)>, String> {
        let mut statement = self
            .conn
            .prepare("SELECT field, version, updated_at FROM settings_field_versions WHERE key = ?1")
            .map_err(|e| e.to_string())?;
        let rows = statement
            .query_map([key], |row| Ok((row.get(0)?, row.get(1)?, row.get(2)?)))
            .map_err(|e| e.to_string())?;
        rows.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())
    }

    pub fn upsert_curriculum_item(
        &self,
        id: &str,
        kind: &str,
        module_id: Option<&str>,
        title: &str,
        summary: &str,
        content_json: &str,
        version: i64,
        checksum: &str,
    ) -> Result<(), String> {
        let now = Utc::now().to_rfc3339();
        self.conn
            .execute(
                "INSERT INTO curriculum_items(id, kind, module_id, title, title_norm, summary, content_json, content_norm, version, cached_at, checksum)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)
                 ON CONFLICT(id) DO UPDATE SET kind=excluded.kind, module_id=excluded.module_id, title=excluded.title,
                   title_norm=excluded.title_norm, summary=excluded.summary, content_json=excluded.content_json,
                   content_norm=excluded.content_norm, version=excluded.version, cached_at=excluded.cached_at, checksum=excluded.checksum",
                params![id, kind, module_id, title, normalize(title), summary, content_json, normalize(content_json), version, now, checksum],
            )
            .map_err(|e| e.to_string())?;
        Ok(())
    }

    pub fn upsert_dependency_edge(
        &self,
        from_id: &str,
        to_id: &str,
        kind: &str,
        note_vi: Option<&str>,
    ) -> Result<(), String> {
        self.conn
            .execute(
                "INSERT OR REPLACE INTO dependency_edges(from_id, to_id, kind, note_vi) VALUES (?1, ?2, ?3, ?4)",
                params![from_id, to_id, kind, note_vi],
            )
            .map_err(|e| e.to_string())
            .map(|_| ())
    }

    pub fn search_curriculum(&self, query: &str) -> Result<Vec<String>, String> {
        let pattern = fts_pattern(query);
        if pattern.is_empty() {
            return Ok(Vec::new());
        }
        let mut statement = self
            .conn
            .prepare("SELECT id FROM curriculum_fts JOIN curriculum_items ON curriculum_items.rowid = curriculum_fts.rowid WHERE curriculum_fts MATCH ?1 ORDER BY rank")
            .map_err(|e| e.to_string())?;
        let rows = statement
            .query_map([pattern], |row| row.get(0))
            .map_err(|e| e.to_string())?;
        rows.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())
    }

    pub fn create_note(
        &self,
        id: &str,
        entity_id: &str,
        title: &str,
        body: &str,
    ) -> Result<i64, String> {
        let now = Utc::now().to_rfc3339();
        self.conn
            .execute(
                "INSERT INTO notes(id, entity_id, title, title_norm, body, body_norm, version, updated_at, sync_status)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6, 1, ?7, 'pending')",
                params![id, entity_id, title, normalize(title), body, normalize(body), now],
            )
            .map_err(|e| e.to_string())?;
        Ok(1)
    }

    pub fn update_note(&mut self, id: &str, title: &str, body: &str) -> Result<i64, String> {
        let now = Utc::now().to_rfc3339();
        let tx = self.conn.transaction().map_err(|e| e.to_string())?;
        let old: i64 = tx
            .query_row("SELECT version FROM notes WHERE id = ?1", [id], |row| row.get(0))
            .optional()
            .map_err(|e| e.to_string())?
            .ok_or_else(|| "Note not found".to_string())?;
        let version = old + 1;
        tx.execute(
            "INSERT INTO edit_history(id, entity_id, snapshot_json, created_at) VALUES (?1, ?2, ?3, ?4)",
            params![
                format!("hist_{id}_{old}"),
                id,
                serde_json::json!({ "title": title, "body": body }).to_string(),
                now
            ],
        )
        .map_err(|e| e.to_string())?;
        tx.execute(
            "UPDATE notes SET title=?2, title_norm=?3, body=?4, body_norm=?5, version=?6, updated_at=?7, sync_status='pending' WHERE id=?1",
            params![id, title, normalize(title), body, normalize(body), version, now],
        )
        .map_err(|e| e.to_string())?;
        tx.commit().map_err(|e| e.to_string())?;
        Ok(version)
    }

    pub fn list_notes(&self) -> Result<Vec<String>, String> {
        let mut statement = self
            .conn
            .prepare("SELECT json_object('id', id, 'entityId', entity_id, 'title', title, 'body', body, 'version', version, 'updatedAt', updated_at, 'deleted', deleted = 1, 'syncStatus', sync_status) FROM notes ORDER BY updated_at DESC")
            .map_err(|e| e.to_string())?;
        let rows = statement
            .query_map([], |row| row.get(0))
            .map_err(|e| e.to_string())?;
        rows.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())
    }

    pub fn search_notes(&self, query: &str) -> Result<Vec<String>, String> {
        let pattern = fts_pattern(query);
        if pattern.is_empty() {
            return Ok(Vec::new());
        }
        let mut statement = self
            .conn
            .prepare("SELECT json_object('id', n.id, 'entityId', n.entity_id, 'title', n.title, 'body', n.body, 'version', n.version) FROM notes_fts f JOIN notes n ON n.rowid = f.rowid WHERE notes_fts MATCH ?1 ORDER BY rank")
            .map_err(|e| e.to_string())?;
        let rows = statement
            .query_map([pattern], |row| row.get(0))
            .map_err(|e| e.to_string())?;
        rows.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())
    }

    pub fn save_project(
        &mut self,
        id: &str,
        name: &str,
        files_json: &str,
        active_file: &str,
        profile_id: &str,
    ) -> Result<i64, String> {
        let now = Utc::now().to_rfc3339();
        let tx = self.conn.transaction().map_err(|e| e.to_string())?;
        let old: i64 = tx
            .query_row("SELECT version FROM projects WHERE id = ?1", [id], |row| row.get(0))
            .optional()
            .map_err(|e| e.to_string())?
            .unwrap_or(0);
        let version = old + 1;
        tx.execute(
            "INSERT INTO projects(id, name, files_json, active_file, profile_id, updated_at, version, sync_status)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, 'pending')
             ON CONFLICT(id) DO UPDATE SET name=excluded.name, files_json=excluded.files_json, active_file=excluded.active_file,
               profile_id=excluded.profile_id, updated_at=excluded.updated_at, version=excluded.version, sync_status='pending'",
            params![id, name, files_json, active_file, profile_id, now, version],
        )
        .map_err(|e| e.to_string())?;
        tx.execute(
            "INSERT INTO edit_history(id, entity_id, snapshot_json, created_at) VALUES (?1, ?2, ?3, ?4)",
            params![
                format!("hist_{id}_{version}"),
                id,
                files_json,
                now
            ],
        )
        .map_err(|e| e.to_string())?;
        tx.commit().map_err(|e| e.to_string())?;
        Ok(version)
    }

    pub fn list_projects(&self) -> Result<Vec<String>, String> {
        let mut statement = self
            .conn
            .prepare("SELECT json_object('id', id, 'name', name, 'files', json(files_json), 'activeFile', active_file, 'profileId', profile_id, 'updatedAt', updated_at, 'version', version, 'syncStatus', sync_status) FROM projects ORDER BY updated_at DESC")
            .map_err(|e| e.to_string())?;
        let rows = statement
            .query_map([], |row| row.get(0))
            .map_err(|e| e.to_string())?;
        rows.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())
    }

    pub fn save_test_collection(&self, id: &str, name: &str, cases_json: &str) -> Result<(), String> {
        let now = Utc::now().to_rfc3339();
        self.conn
            .execute(
                "INSERT INTO test_collections(id, name, cases_json, updated_at) VALUES (?1, ?2, ?3, ?4)
                 ON CONFLICT(id) DO UPDATE SET name=excluded.name, cases_json=excluded.cases_json, updated_at=excluded.updated_at",
                params![id, name, cases_json, now],
            )
            .map_err(|e| e.to_string())?;
        Ok(())
    }

    pub fn list_test_collections(&self) -> Result<Vec<String>, String> {
        let mut statement = self
            .conn
            .prepare("SELECT json_object('id', id, 'name', name, 'cases', json(cases_json), 'updatedAt', updated_at) FROM test_collections ORDER BY updated_at DESC")
            .map_err(|e| e.to_string())?;
        let rows = statement
            .query_map([], |row| row.get(0))
            .map_err(|e| e.to_string())?;
        rows.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())
    }

    pub fn add_progress_event(
        &self,
        id: &str,
        entity_id: &str,
        event_type: &str,
        payload_json: &str,
    ) -> Result<(), String> {
        self.conn
            .execute(
                "INSERT OR REPLACE INTO progress_events(id, entity_id, event_type, payload_json, occurred_at, version, synced_at)
                 VALUES (?1, ?2, ?3, ?4, ?5, 1, NULL)",
                params![id, entity_id, event_type, payload_json, Utc::now().to_rfc3339()],
            )
            .map_err(|e| e.to_string())?;
        Ok(())
    }

    pub fn progress_events(&self, entity_id: &str) -> Result<Vec<String>, String> {
        let mut statement = self
            .conn
            .prepare("SELECT json_object('id', id, 'entityId', entity_id, 'eventType', event_type, 'payload', json(payload_json), 'occurredAt', occurred_at, 'version', version) FROM progress_events WHERE entity_id = ?1 ORDER BY occurred_at")
            .map_err(|e| e.to_string())?;
        let rows = statement
            .query_map([entity_id], |row| row.get(0))
            .map_err(|e| e.to_string())?;
        rows.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())
    }

    pub fn save_submission(
        &self,
        id: &str,
        problem_id: &str,
        source: &str,
        verdict: &str,
        environment: &str,
        stdout: &str,
        stderr: &str,
        exit_code: Option<i32>,
        duration_ms: u64,
    ) -> Result<(), String> {
        self.conn
            .execute(
                "INSERT INTO submissions(id, problem_id, source, verdict, environment, stdout, stderr, exit_code, duration_ms, created_at)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)",
                params![id, problem_id, source, verdict, environment, stdout, stderr, exit_code, duration_ms as i64, Utc::now().to_rfc3339()],
            )
            .map_err(|e| e.to_string())?;
        Ok(())
    }

    pub fn enqueue_outbox(
        &self,
        id: &str,
        entity_id: &str,
        entity_type: &str,
        op_type: &str,
        payload_json: &str,
        policy: &str,
        idempotency_key: &str,
        version: i64,
    ) -> Result<(), String> {
        self.conn
            .execute(
                "INSERT OR IGNORE INTO outbox(id, entity_id, entity_type, op_type, payload_json, policy, idempotency_key, version, created_at, status)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, 'pending')",
                params![id, entity_id, entity_type, op_type, payload_json, policy, idempotency_key, version, Utc::now().to_rfc3339()],
            )
            .map_err(|e| e.to_string())?;
        Ok(())
    }

    pub fn due_outbox(&self, now: &str) -> Result<Vec<String>, String> {
        let mut statement = self
            .conn
            .prepare("SELECT json_object('id', id, 'entityId', entity_id, 'entityType', entity_type, 'opType', op_type, 'payload', json(payload_json), 'policy', policy, 'idempotencyKey', idempotency_key, 'version', version, 'createdAt', created_at, 'retryCount', retry_count, 'status', status, 'lastError', last_error, 'nextAttemptAt', next_attempt_at) FROM outbox WHERE status='pending' AND retry_count < 5 AND (next_attempt_at IS NULL OR next_attempt_at <= ?1) ORDER BY created_at")
            .map_err(|e| e.to_string())?;
        let rows = statement
            .query_map([now], |row| row.get(0))
            .map_err(|e| e.to_string())?;
        rows.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())
    }

    pub fn all_progress_events(&self, limit: i64) -> Result<Vec<String>, String> {
        let mut statement = self
            .conn
            .prepare("SELECT json_object('id', id, 'entityId', entity_id, 'eventType', event_type, 'payload', json(payload_json), 'occurredAt', occurred_at, 'version', version, 'syncedAt', synced_at) FROM progress_events ORDER BY occurred_at DESC LIMIT ?1")
            .map_err(|e| e.to_string())?;
        let rows = statement
            .query_map([limit], |row| row.get(0))
            .map_err(|e| e.to_string())?;
        rows.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())
    }

    pub fn all_outbox(&self) -> Result<Vec<String>, String> {
        let mut statement = self
            .conn
            .prepare("SELECT json_object('id', id, 'entityId', entity_id, 'entityType', entity_type, 'opType', op_type, 'payload', json(payload_json), 'policy', policy, 'idempotencyKey', idempotency_key, 'version', version, 'createdAt', created_at, 'retryCount', retry_count, 'status', status, 'lastError', last_error, 'nextAttemptAt', next_attempt_at) FROM outbox ORDER BY created_at")
            .map_err(|e| e.to_string())?;
        let rows = statement
            .query_map([], |row| row.get(0))
            .map_err(|e| e.to_string())?;
        rows.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())
    }

    pub fn update_outbox(
        &self,
        id: &str,
        status: &str,
        last_error: Option<&str>,
        retry_count: i64,
        next_attempt_at: Option<&str>,
    ) -> Result<(), String> {
        self.conn
            .execute(
                "UPDATE outbox SET status=?2, last_error=?3, retry_count=?4, next_attempt_at=?5 WHERE id=?1",
                params![id, status, last_error, retry_count, next_attempt_at],
            )
            .map_err(|e| e.to_string())?;
        Ok(())
    }

    #[allow(clippy::too_many_arguments)]
    pub fn replace_outbox(
        &self,
        id: &str,
        payload_json: &str,
        policy: &str,
        idempotency_key: &str,
        version: i64,
        status: &str,
        last_error: Option<&str>,
        retry_count: i64,
        next_attempt_at: Option<&str>,
    ) -> Result<(), String> {
        self.conn
            .execute(
                "UPDATE outbox SET payload_json=?2, policy=?3, idempotency_key=?4, version=?5, status=?6, last_error=?7, retry_count=?8, next_attempt_at=?9 WHERE id=?1",
                params![
                    id,
                    payload_json,
                    policy,
                    idempotency_key,
                    version,
                    status,
                    last_error,
                    retry_count,
                    next_attempt_at
                ],
            )
            .map_err(|e| e.to_string())?;
        Ok(())
    }

    pub fn remove_outbox(&self, id: &str) -> Result<(), String> {
        self.conn
            .execute("DELETE FROM outbox WHERE id=?1", params![id])
            .map_err(|e| e.to_string())?;
        Ok(())
    }

    pub fn outbox_counts(&self) -> Result<(i64, i64, i64), String> {
        self.conn
            .query_row(
                "SELECT
                   SUM(CASE WHEN status='pending' THEN 1 ELSE 0 END),
                   SUM(CASE WHEN status='conflict' THEN 1 ELSE 0 END),
                   SUM(CASE WHEN status='failed' THEN 1 ELSE 0 END)
                 FROM outbox",
                [],
                |row| Ok((row.get::<_, Option<i64>>(0)?.unwrap_or(0), row.get::<_, Option<i64>>(1)?.unwrap_or(0), row.get::<_, Option<i64>>(2)?.unwrap_or(0))),
            )
            .map_err(|e| e.to_string())
    }

    pub fn get_sync_state(&self, key: &str) -> Result<Option<String>, String> {
        self.conn
            .query_row("SELECT value FROM sync_state WHERE key = ?1", [key], |row| row.get(0))
            .optional()
            .map_err(|e| e.to_string())
    }

    pub fn set_sync_state(&self, key: &str, value: &str) -> Result<(), String> {
        self.conn
            .execute(
                "INSERT INTO sync_state(key, value) VALUES (?1, ?2) ON CONFLICT(key) DO UPDATE SET value=excluded.value",
                params![key, value],
            )
            .map_err(|e| e.to_string())?;
        Ok(())
    }
}

pub fn normalize(input: &str) -> String {
    input
        .nfd()
        .filter(|c| !unicode_normalization::char::is_combining_mark(*c))
        .map(|c| match c {
            'đ' | 'Đ' => 'd',
            other => other.to_lowercase().next().unwrap_or(other),
        })
        .collect::<String>()
        .trim()
        .to_string()
}

fn fts_pattern(query: &str) -> String {
    normalize(query)
        .split_whitespace()
        .map(|term| format!("\"{term}\""))
        .collect::<Vec<_>>()
        .join(" AND ")
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn migrations_are_idempotent_and_fts_works() {
        let mut db = Database::in_memory().unwrap();
        db.apply_migrations().unwrap();
        db.upsert_curriculum_item("lesson_1", "algorithm", None, "Tổng tiền tố", "prefix sum", "{}", 1, "abc")
            .unwrap();
        assert_eq!(db.search_curriculum("tong tien to").unwrap(), vec!["lesson_1"]);
        db.create_note("note_1", "lesson_1", "Đạ cú số", "Tổng tiền tố").unwrap();
        assert_eq!(db.search_notes("da cu so").unwrap().len(), 1);
        assert_eq!(db.update_note("note_1", "Fenwick", "lowbit").unwrap(), 2);
    }

    #[test]
    fn settings_versions_and_outbox_are_durable() {
        let mut db = Database::in_memory().unwrap();
        assert_eq!(db.set_setting("user", "{\"theme\":\"dark\"}").unwrap(), 1);
        assert_eq!(db.set_setting("user", "{\"theme\":\"light\"}").unwrap(), 2);
        assert_eq!(db.get_setting("user").unwrap().unwrap(), "{\"theme\":\"light\"}");
        assert!(db.field_versions("user").unwrap().iter().any(|(_, v, _)| *v == 2));
        db.enqueue_outbox("op_1", "note_1", "note", "update", "{}", "versioned-conflict", "note_1:2:update", 2)
            .unwrap();
        assert_eq!(db.due_outbox("2026-01-01T00:00:00Z").unwrap().len(), 1);
        db.update_outbox("op_1", "failed", Some("offline"), 1, Some("2030-01-01T00:00:00Z"))
            .unwrap();
        assert!(db.due_outbox("2026-01-01T00:00:00Z").unwrap().is_empty());
    }

    #[test]
    fn outbox_conflict_actions_rewrite_durable_rows() {
        let mut db = Database::in_memory().unwrap();
        db.apply_migrations().unwrap();
        db.enqueue_outbox("op_1", "note_1", "note", "update", "{\"title\":\"old\"}", "versioned-conflict", "note_1:1:update", 1)
            .unwrap();
        db.replace_outbox(
            "op_1",
            "{\"title\":\"new\"}",
            "versioned-conflict",
            "note_1:6:update",
            6,
            "pending",
            None,
            0,
            None,
        )
        .unwrap();
        let rows = db.all_outbox().unwrap();
        assert_eq!(rows.len(), 1);
        assert!(rows[0].contains("\"version\":6"));
        assert!(rows[0].contains("\"nextAttemptAt\":null"));
        assert_eq!(db.due_outbox("2026-01-01T00:00:00Z").unwrap().len(), 1);
        db.remove_outbox("op_1").unwrap();
        assert!(db.all_outbox().unwrap().is_empty());
    }

    #[test]
    fn backup_creates_readable_database() {
        let dir = tempfile::tempdir().unwrap();
        let source = dir.path().join("source.db");
        let target = dir.path().join("backup.db");
        let mut db = Database::open(&source).unwrap();
        db.set_setting("a", "1").unwrap();
        db.backup_to(&target).unwrap();
        assert!(Connection::open(&target).is_ok());
    }
}
