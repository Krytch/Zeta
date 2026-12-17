# ZETA Data Model (Audit + Phase 02 Foundation)

**Status:** IMPLEMENTED (audit documentation + gap map)  
**Verified:** based on inspected schema/code (`packages/database/migrations/*`, `packages/native-core/src/database.rs`, `packages/shared-types/src/index.ts`, `packages/postgres-sync/src/*`, `infrastructure/firebase/*`).

## 1. Current storage model (actual)

### SQLite (desktop/local authoritative cache)
Tables present (`0001_init.sql`):
- `schema_meta` (migration tracking)
- `user_profile` (local profile)
- `settings` + `settings_field_versions` (LWW by field)
- `curriculum_items` + `dependency_edges`
- `notes`
- `bookmarks`
- `progress_events`
- `projects`
- `code_snippets`
- `test_collections`
- `submissions`
- `offline_tasks`
- `outbox`
- `sync_state`
- `edit_history`

FTS (`0002_fts.sql`):
- `notes_fts`, `curriculum_fts` + triggers

### Postgres (self-hosted sync store)
Tables present (`packages/postgres-sync/src/index.ts` / `schema.ts`):
- `sync_documents` (uid, collection, document_id, data jsonb, version, updated_at)
- `outbox_processed` (uid, idempotency_key, operation_id, applied_at)

### Firebase (cloud)
- Client sync uses Firestore REST / Functions endpoint (main project config).
- Firestore rules currently protect user-scoped paths: `users/{uid}/settings|notes|projects|progress|bookmarks` and `submissions/{submissionId}` read by owner; writes disabled client-side (server/function path intended).
- Function `syncOutbox` applies idempotency + policy checks transactionally.

## 2. Current domain contracts (shared-types)
Present: `UserSettings`, `Project`, `Note`, `ProgressEvent`, `Bookmark`, `Submission`, `Lesson`, `Problem`, `CurriculumModule`, `OutboxOperation`, `SyncSnapshot`, `TestCase`, etc.

Missing/partial vs Phase 02 target:
- No first-class `User`, `Role`, `Permission`, `UserRole` contracts (admin is UID allowlist only).
- No `ProblemTag`, `TestCase` persistence model (only judge input types), no `Subtask`, no `SubmissionResult` entity.
- No `WikiArticle/WikiCategory/WikiRevision` data contracts (knowledge package uses content snapshots, not CMS DB model).
- No `Course`, `LessonProgress` (separate from event log), no `Contest`, no `Notification`, no `AuditLog` contract shared across server/client.
- `Problem` contract is minimal (no statement metadata model beyond title/source/url/topic ids).

## 3. Conflict/sync policies (current)
Defined in `packages/config/src/index.ts` and mirrored in sync engines:
- `settings`: `field-level-lww`
- `note`: `versioned-conflict`
- `project`: `versioned-conflict`
- `progress`: `merge-progress-events`
- `bookmark`: `versioned-conflict`
- `submission`: `immutable`
- `curriculum`: `server-authoritative`

This is a good baseline and must be preserved.

## 4. Target Phase 02 entity coverage (required)

### Identity & access
- `users` (auth identity linkage; Firebase UID / local device mapping)
- `profiles` (display, avatar, locale, preferences)
- `roles`, `permissions`, `role_permissions`, `user_roles`

### Learning/content
- `courses`, `lessons`, `lesson_progress`, `learning_progress_events` (event log)
- `wiki_categories`, `wiki_articles`, `wiki_revisions`
- `bookmarks`

### Problems/judge
- `problems`, `problem_tags`, `problem_tag_map`
- `test_cases`, `subtasks`, `subtask_test_cases`
- `submissions`, `submission_results`

### Community/ops
- `contests` (+ participants/problems later)
- `notifications`
- `audit_logs`

### Sync/system
- `outbox_operations` (exists as `outbox`)
- `sync_state` (exists)
- `sync_conflicts` (missing; needed for no-silent-overwrite UX)

## 5. Gap matrix (current -> target)

| Target entity | Current state | Gap | Safe next action |
|---|---|---|---|
| Users/Profiles | local `user_profile` only | no cloud/shared user model | additive profile schema + shared type |
| Roles/Permissions | `ADMIN_UIDS` env only | no RBAC tables/contracts | add server-side RBAC model (keep env fallback) |
| Problems | in-code/static + basic contract | no DB metadata model | additive metadata tables |
| ProblemTags/TestCases/Subtasks | partial in-memory types only | no persistence | additive tables + contracts |
| Submissions | exists (basic) | missing structured `submission_results` | additive child table |
| WikiArticles/Categories/Revisions | content snapshots only | no CMS DB model | additive CMS tables (separate from public content snapshots) |
| Courses/Lessons/LearningProgress | curriculum lessons + progress events | no normalized progress/course entities | additive tables/views/contracts |
| Contests/Notifications/AuditLogs | admin audit in-memory only | no persistence/contracts | additive tables + API contracts |
| Sync conflicts | policy exists, status counts only | no conflict records/UI payload | add `sync_conflicts` + endpoints/UI |

## 6. Migration rules (Phase 02)
- Additive migrations only (no drop/rename destructive changes without backfill plan).
- Preserve existing table names/data.
- Version every schema change in SQLite migrations and Postgres schema/migrations.
- Keep Rust embedded migrations in sync with `packages/database/migrations`.
- Backfill defaults in migration code; never require manual data edits.
