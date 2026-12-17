# DATABASE_SCHEMA.md — CP Learning Studio

## 1. Local SQLite (`packages/database/migrations`)
- Lưu trữ offline-first trên desktop: settings, curriculum cache, lessons, projects, test cases, progress events, và `sync_outbox` (idempotency key, entity type, operation, version, retry count).

## 2. Cloud Firestore (3-Project Architecture)
- **CMSN (`cmsn-12345`):** `users/{uid}`, `profiles/{uid}`, `preferences/{uid}`, `learning_progress/{uid}`, `achievements/{uid}`.
- **Recording (`recording-1f600`):** `wiki_categories`, `wiki_articles`, `lessons`, `curriculum`, `problems`, `problem_tags`, `test_metadata`.
- **Z10T1 (`z10t1-1234`):** `analytics_daily`, `analytics_monthly`, `archives`, `background_jobs`, `auxiliary_logs`.

## 3. PostgreSQL Self-Hosted (`packages/postgres-sync`)
- Kiểm chứng qua PGlite integration tests (`pglite.test.ts`): document store, idempotency ledger, version conflict rollback, cursor-based pull.
