# ZETA Sync Architecture (Phase 02 Foundation)

**Status:** IMPLEMENTED (documentation + audit of real sync path)  
**Verified:** code inspected; sync-related unit tests pass in `npm run test:ts` (2026-03-13). No emulator/integration run in this pass.

## 1. Current sync model (actual)

Zeta uses a **local-first outbox** pattern.

### Client-side
- UI/domain actions create outbox operations (`packages/core/src/index.ts`).
- Desktop adapter persists outbox in SQLite via Tauri commands (`apps/desktop/src/adapters/platform.ts`, `apps/desktop/src-tauri/src/lib.rs`).
- Web adapter persists outbox in `localStorage`.
- Sync loop/drain logic is in `packages/sync-engine/src/firebase.ts` (`drainOutbox`).

### Server-side / cloud apply
- Preferred cloud path: Firebase HTTPS Function `syncOutbox` (`infrastructure/firebase/functions/src/index.ts`) with Firebase ID token verification and transaction-based idempotency.
- Self-hosted path: `/api/syncOutbox` and `/api/syncState` (`apps/server/src/index.ts`) backed by Postgres (`packages/postgres-sync`).
- Firebase provider in client can also use direct Firestore REST writes only if explicitly enabled (`allowDirectFirestoreWrites`).

## 2. Data ownership / source of truth (current)

- **Local device UI state:** local SQLite/localStorage cache + outbox queue.
- **User-owned synced entities (settings/notes/projects/progress/bookmarks/submissions):** server-validated sync store (Firestore via Function or Postgres) is authoritative after acceptance.
- **Curriculum content:** server-authoritative; client writes rejected by policy.
- **Admin audit (server):** in-memory only in current server implementation (not durable).

## 3. Conflict policies (preserve)
From `packages/config/src/index.ts` and mirrored in sync engines:
- `settings` -> `field-level-lww`
- `note` -> `versioned-conflict`
- `project` -> `versioned-conflict`
- `progress` -> `merge-progress-events`
- `bookmark` -> `versioned-conflict`
- `submission` -> `immutable`
- `curriculum` -> `server-authoritative`

## 4. Current guarantees
- **Idempotency:** outbox operations carry deterministic `idempotencyKey`; server stores processed keys (`outbox_processed` / Firestore ledger doc).
- **Retry/backoff:** `MAX_RETRIES=5`, exponential delay (`2s` base, capped at 5 min).
- **No direct client write requirement (intended):** Firestore rules block client writes for synced collections; client should push via server/function.
- **Partial duplicate safety:** progress uses operation ID as document ID; immutable submissions reject duplicates.

## 5. Gaps / risks (Phase 02)
- **Conflict UX missing:** version conflicts become rejected ops/errors; no user-facing resolution workflow.
- **No durable conflict log table:** cannot inspect/resolve historical conflicts consistently.
- **Firebase 3-project separation not fully wired in runtime:** config names exist for main/content/aux, but active sync/auth path mainly uses main project + one functions base URL.
- **Direct Firestore mode exists (opt-in):** useful for experiments but weaker than server policy path; must remain guarded.
- **Server admin audit log is in-memory:** lost on restart.
- **Desktop/web sync status parity incomplete:** UI has status counts but limited diagnostics (last error details, conflict items).

## 6. Target sync architecture (incremental)

### Write path (target)
1. UI action -> validate locally -> persist local state -> append outbox op.
2. Outbox drain batches ops (bounded, e.g. 100-500).
3. Server/function validates auth + ownership + schema + policy.
4. Transaction applies mutation + records idempotency key.
5. Client marks acked ops synced; rejected ops become `conflict`/`failed` with structured reason.

### Read/pull path (target)
- Pull by `since` cursor (server time / updatedAt).
- Apply remote changes via deterministic merge rules.
- Track per-collection cursor/checkpoint in `sync_state`.

### Conflict handling (target, no silent overwrite)
- Version conflict creates `sync_conflicts` record (local op, remote version, entity, reason).
- UI shows conflict inbox with actions: keep local, keep remote, manual merge (entity-specific).
- Never auto-discard newer remote data.

## 7. Firebase 3-project plan (must preserve separation)
- **CMSN (main):** Auth + user-owned profile/progress/settings/bookmarks/submissions metadata.
- **Recording:** wiki/problemset/learning content (read-mostly; admin publish pipeline).
- **Z10T1:** auxiliary analytics/cache/archive/non-critical workloads.

Implementation rule: separate clients/config objects per project; never cross-write user-owned data into content/aux projects.

## 8. Operational checks / next verification
- Add emulator-backed tests for syncOutbox rules/policies (exists partially in infra scripts).
- Add integration test: duplicate idempotency key replay returns accepted/no double-apply.
- Add conflict test: note/project version conflict produces conflict record (not overwrite).
- Add desktop/web offline queue test (enqueue -> restart -> drain).
