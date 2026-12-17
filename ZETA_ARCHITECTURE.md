# ZETA Architecture (Audit-based)

**Status:** IMPLEMENTED (documentation from actual repo audit)  
**Verified:** source files inspected; `npm run typecheck/lint/test:ts/build:web` pass on 2026-03-13 after related fixes.  
**Scope:** describes current architecture + target boundaries for Phase 02 (no destructive rewrite performed).

## 1. Repository map (actual)

### Apps
- `apps/desktop` — React + Vite frontend; also hosts Tauri desktop shell (`src-tauri/`).
  - UI: `src/App.tsx`, `src/views/*`
  - Platform boundary: `src/adapters/platform.ts` (`DesktopAdapter` via Tauri invoke, `WebAdapter` fallback)
  - Firebase client/sync integration: `src/adapters/firebase.ts`
- `apps/server` — Node HTTP API server (`src/index.ts`) for execute/tutor/sync/admin endpoints.

### Packages (shared/domain)
- `packages/shared-types` — domain contracts (`Lesson`, `Project`, `OutboxOperation`, etc.)
- `packages/core` — domain helpers (IDs/time, outbox creation, conflict resolution, judge scoring, normalization)
- `packages/config` — app constants, compiler profiles, conflict policy map
- `packages/sync-engine` — outbox retry/backoff, Firebase/HTTP providers, sync store contract
- `packages/postgres-sync` — Postgres sync store/provider + schema SQL helpers
- `packages/database` — SQLite migration loader (`0001_init.sql`, `0002_fts.sql`) for Node side
- `packages/native-core` — Rust core (SQLite DB, judge executor, migrations embedded) used by Tauri
- Content/domain packages: `curriculum`, `problems`, `knowledge`, `stl-docs`, `visualization-engine`, `learning-engine`, `assessment`, `ai-tutor`

### Infrastructure
- `infrastructure/firebase` — Firestore rules, emulator config, Functions (`syncOutbox`)
- `infrastructure/scripts` — build/release/sync scripts
- `docs/` — project docs/status/plan

## 2. Runtime boundaries (current)

### Desktop
- React UI -> `platform` adapter (`apps/desktop/src/adapters/platform.ts`)
- Desktop adapter -> Tauri `invoke(...)` commands -> Rust (`apps/desktop/src-tauri/src/lib.rs`)
- Rust uses `native_core::Database` (SQLite) + `native_core::Executor` (local C++/Python subprocess execution)

### Web
- Same React UI -> `WebAdapter` (HTTP/localStorage fallback)
- Optional self-hosted server via `VITE_API_BASE_URL` / `VITE_SYNC_BASE_URL`
- Cloud sync push/pull via Firebase Functions endpoint (when configured)

### Server
- `apps/server/src/index.ts` routes:
  - `GET /api/health`
  - `POST /api/execute` (educational subprocess judge)
  - `POST /api/tutor`
  - `POST /api/syncOutbox`
  - `GET /api/syncState`
  - `GET/POST /api/admin/*`
- Auth: Firebase ID token verification (`src/auth.ts`, Google certs). Admin via `ADMIN_UIDS` server-side.
- Sync store: Postgres (`createPostgresSyncProvider`) when `DATABASE_URL` configured.

## 3. What is good (preserve)
- Platform adapter boundary exists (UI does not import Tauri directly).
- Shared types/config/core packages exist and are used.
- Outbox-based sync model exists (idempotency key + retry/backoff + conflict policies).
- Server-side auth/admin checks exist; no service-role key in client code.
- Local execution safeguards exist in both server judge and native core (timeout/output cap/cleanup/temp workspace).

## 4. Current architectural issues (factual)
- **Schema duplication/drift risk:** SQL migrations exist in `packages/database/migrations` but Rust embeds same files and also contains DB logic; runtime behavior can diverge if not kept aligned.
- **Domain model incomplete for Phase 02 target:** current schema/types cover settings/notes/projects/progress/bookmarks/submissions/curriculum cache; missing first-class tables/contracts for roles/permissions/problem tags/testcases/subtasks/submission_results/wiki revisions/categories/courses/lessons progress model/contests/notifications/audit logs.
- **Firebase 3-project separation is configured but not fully enforced in runtime:** env names exist in `.env.example` and `firebase.ts` exposes project IDs, but actual auth/sync client uses main config and one sync endpoint.
- **API contracts inconsistent:** server returns ad-hoc JSON/errors; no shared response envelope/pagination/filter schema.
- **Sync observability/conflict UX limited:** outbox status exists, but no full conflict resolution UI/workflow.
- **Docs/status drift:** `docs/PROJECT_STATUS.md` contains mojibake and stale statements.

## 5. Phase 02 target boundaries (incremental)
- **UI layer:** React views/components only; no direct persistence/network protocol decisions.
- **Application/services:** platform adapter + sync/client services + validation/orchestration.
- **Domain/contracts:** `packages/shared-types` + `packages/core` (pure/domain rules).
- **Data access:** Tauri/Rust + DB migrations + server sync store adapters.
- **Infrastructure:** Firebase Functions/Rules, Postgres schema, deployment config.

## 6. Safe next implementation slices (recommended)
1. Standardize API response/error shape in server + shared type (additive).
2. Add additive SQLite/Postgres migrations for missing metadata/audit/sync tables (no destructive changes).
3. Unify migration source-of-truth strategy (shared SQL files, Rust still embeds generated/checked copy).
4. Add sync conflict records/read model (not silent overwrite) and surface in UI.
5. Expand tests for migration compatibility and sync conflict policies.
