# ZETA API Contracts (Phase 02 Foundation)

**Status:** IMPLEMENTED (documentation + partial code standardization)  
**Verified:** server typecheck passes; `npm run typecheck/lint/test:ts/build:web` PASS (2026-03-13).  
**Phase 06 update (2026-12-13):** submission/judge endpoints, shared verdict/scoring contracts, and submission history/detail UI are implemented; `typecheck`, `lint`, `test:ts` (19 files, 123 tests), and `build:web` PASS. Live smoke: `start:server` + `dev:web` on Node 24 graded a real C++ `p-sum-ab` submission to AC (10 trusted tests) and served it through the history UI.  
**Note:** Existing server keeps backward-compatible JSON shapes for current clients; this document defines the target contract and current actual endpoints.

## 1. Principles
- Validate inputs server-side (never trust client).
- No secrets in client bundles; auth uses Firebase ID token.
- All user-data mutations go through controlled sync/command endpoints (no direct privileged client DB writes).
- Errors must be structured and safe (no stack traces/secrets).
- Additive evolution: keep existing fields until clients migrate.

## 2. Standard response envelope (target)

### Success
```json
{
  "ok": true,
  "data": {},
  "meta": {
    "requestId": "...",
    "timestamp": "2026-03-13T00:00:00.000Z"
  }
}
```

### Error
```json
{
  "ok": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human-readable message",
    "details": {},
    "requestId": "..."
  }
}
```

### Pagination (target)
```json
{
  "ok": true,
  "data": { "items": [] },
  "meta": { "page": 1, "pageSize": 20, "total": 0, "hasMore": false }
}
```

## 3. Current endpoints (actual)

### `GET /api/health`
- Auth: none
- Response (current):
```json
{
  "ok": true,
  "service": "cp-learning-server",
  "judge": "educational-subprocess",
  "auth": "firebase-id-token|disabled-local-development",
  "sync": "configured|unconfigured",
  "ai": "<provider>|unconfigured",
  "lessonCount": 0
}
```
`GET /api/judge/health` also reports the submission and problem-catalog persistence errors.

### `POST /api/execute`
- Auth: Firebase token when verifier configured; local-dev mode may allow unauthenticated (current behavior).
- Request: `ExecuteRequest` (`packages/shared-types`)
  - `language`: `cpp` | `cpp17` | `cpp20` | `python` | `python3` | `java`
  - `sources`: `[{path, content}]` (1..32, total <= 2MB)
  - `entryPath?`, `toolchainPath?` (required for cpp), `standard?`, `args?`, `stdin?`, `stdinPath?`, `timeoutMs?`, `outputLimitBytes?`
- Validation:
  - C++: no compiler args from client in server path (`args` must be empty), timeout 1..60000, output cap 1..1048576
  - Python: `.py` entryPath, no compiler args
  - Java: `.java` entryPath, no compiler args
- Response: `ExecuteResult`
- Errors: HTTP 400/401/403/413/500 with `{ "error": "..." }` (current)

### Judge queue endpoints
- `GET /api/judge/languages`: registry + runtime availability per language.
- `GET /api/judge/health`: queue health, isolation mode, worker identity, submission-store persistence error.
- `POST /api/judge/submissions`: enqueue a trusted judge job; `GET /api/judge/submissions/:id`: queue record.
- Isolation is **not** a security sandbox. Only labeled local-subprocess execution is verified in this workspace.

### Submission endpoints (Phase 06)
All submission writes are server-owned: clients never provide expected outputs or hidden testcases.

#### `POST /api/submissions`
- Auth: Firebase token when verifier configured (owner = token UID).
- Request:
```json
{
  "problemId": "p-sum-ab",
  "language": "cpp17",
  "source": "...",
  "request": { "executionId": "...", "sources": [{ "path": "main.cpp", "content": "..." }], "...": "ExecuteRequest" },
  "clientRequestId": "optional-idempotency-key"
}
```
- The server resolves the managed problem catalog first, then built-in problems (version 1); unknown or unpublished problems -> `404`.
- `problemVersion` is server-assigned from the resolved problem revision; a client-supplied version is ignored.
- Grading uses trusted server-side tests only. Client-supplied `tests`/expected outputs are ignored by design.
- `202` returns the public submission projection: no `source` in list results; internals (`judgeRequest`, `tests`, `scoring`, queue links) are never serialized.

#### `GET /api/submissions`
- Auth: owner; `all=true` requires admin.
- Filters: `verdict`, `language`, `problemId`, `status`, `sort=createdAt|scorePercent|durationMs`, `order=asc|desc`, `limit`, `offset`.
- Response: `{ items: SubmissionListItem[], total }`; list items expose `hasSource`, not source text.

#### `GET /api/submissions/:id`
- Auth: owner or admin (`403` otherwise).
- Response: `OnlineSubmission` (verdict, score, runtime, memory when measured, source, test summaries, compile output, timeline, rejudge links).
- Hidden test inputs/expected outputs are never returned.

#### `POST /api/submissions/:id/rejudge`
- Auth: admin only (`ADMIN_UIDS` server allow-list; never client roles).
- Policy: creates a new submission linked via `rejudgeOf`, reusing the original problem version, source, test set and judge-config snapshot (not silently current toolchains). After a restart, tests are re-resolved by exact problem revision from the managed catalog/history before falling back to built-ins.
- `202` returns the new submission; the original records `rejudgeIds` and a timeline entry; audit entry is appended.

#### `POST /api/submissions/:id/report`
- Auth: owner or admin.
- Request: `{ reason: string (1..2000), kind?: "submission" | "testcase" }`
- `201` returns the report (`OPEN`).

#### Admin review endpoints
- `GET /api/admin/submissions`: admin list with the same filters as user history.
- `GET /api/admin/judge/errors`: admin view of queue `ERROR` records + worker health.
- `GET /api/admin/reports?status=OPEN|RESOLVED`: admin report queue.
- `POST /api/admin/reports/:id/resolve`: admin resolution with audit entry.
- `GET /api/admin/overview` and `POST /api/admin/audit` remain as documented below.

### Managed problem catalog (Phase 04 slice)
Server-owned problem revisions with hidden tests, explicit samples, version history and audit.
Public projections never include hidden inputs or expected outputs.

#### `GET /api/problems`
- Auth: none. Returns `{ problems: OfficialProblemSummary[] }` for published problems only
  (id, version, title, difficulty, tags, limits, maxPoints, subtask summaries).

#### `GET /api/problems/:id`
- Auth: none. Returns `OfficialProblemDetail` for a published problem; only tests with
  `hidden: false` appear in `samples`. Unpublished/unknown -> `404`.

#### `GET /api/admin/problems`
- Auth: admin only (`ADMIN_UIDS`). Returns full records **including hidden tests** + persistence error.

#### `POST /api/admin/problems`
- Auth: admin only. Body: problem fields + `tests[]`.
  - `tests[].hidden` defaults to `true`; only `hidden: false` is public as a sample.
  - `subtasks[]` reference existing test ids; total points must be <= `maxPoints`.
  - `published` defaults to `false`.
- `id` is immutable, 3..64 lowercase/digit/dash chars; unknown fields are ignored.
- `201` returns the full admin record, version `1`; audit entry `problem.create`.

#### `PUT /api/admin/problems/:id`
- Auth: admin only. Partial update (omitted fields keep the previous value).
- Every edit bumps `version`; previous revisions are kept in bounded history for rejudge.
- `200` returns the updated record; audit entry `problem.update`.

### `POST /api/tutor`
- Auth: required when verifier configured
- Request: `{ messages: [{role:"user"|"assistant", content:string}], problemId? }` (1..20 messages, <=20k chars total)
- Response: `{ reply, provider, model }`
- Errors: `{ error }`

### `POST /api/syncOutbox`
- Auth: Firebase ID token required when verifier configured
- Request: `{ operations: OutboxOperation[], uid?: string }`
- Rules:
  - operations must be array, max 500
  - token UID must match requested UID when both present
- Response: `SyncPushResult` `{ accepted: string[], rejected: {id,error}[] }`

### `GET /api/syncState?uid=&since=`
- Auth: Firebase ID token required when verifier configured
- Response: `SyncPullResult` `{ changes: unknown[], serverTime: string }`

### `GET /api/admin/overview`
- Auth: admin (server-side `ADMIN_UIDS`)
- Response: overview JSON (lesson/problem/audit counts)

### `POST /api/admin/audit`
- Auth: admin
- Request: `{ action: string, target?: string }`
- Response: `{ ok: true, entry }`

## 4. Validation/error mapping (current)
- `400` validation/input (`VALIDATION_ERROR`)
- `401` missing/invalid token (`UNAUTHORIZED`)
- `403` forbidden/admin or UID mismatch (`FORBIDDEN`)
- `404` unknown endpoint (`NOT_FOUND`)
- `413` payload too large (`PAYLOAD_TOO_LARGE`)
- `500` internal error (`INTERNAL_ERROR`)
- `502` upstream AI provider failure (`UPSTREAM_ERROR`)

## 5. Phase 02 contract gaps (not implemented)
- Shared envelope types exported from `packages/shared-types` and used by all clients.
- Request/response schemas for problem/wiki/contest/notification entities.
- Cursor/page pagination + filtering/sorting conventions.
- Consistent machine error codes in responses.
- API versioning (`/api/v1`) and OpenAPI document generation.
- Durable submission storage: Phase 06 uses a JSON snapshot file (`.data/submissions.json`) plus an in-memory queue; a Postgres/SQLite submission schema is a Phase 04 follow-up.
- Hidden testcase/problem-version CMS: official scoring currently uses built-in problem tests (not secret); hidden tests need the Phase 04 CMS.

## 6. Compatibility plan
- Phase A (now): document contract + keep legacy `{error}`/raw shapes.
- Phase B: add `ok/data/error.code` envelope server-side while keeping legacy fields.
- Phase C: migrate desktop/web adapters to typed envelope.
