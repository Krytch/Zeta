# EXECUTIVE_SUMMARY.md — CP Learning Studio (Zeta)

Tài liệu tổng hợp kiến trúc kỹ thuật và trạng thái xác minh thực tế của **CP Learning Studio (Zeta)**.

## 1. Kiến trúc hệ thống đang vận hành
- **Hybrid Desktop + Web:** `apps/desktop` (React 19, TypeScript strict, Vite 7, Monaco Editor, Tauri 2 + Rust `native-core` + SQLite).
- **Backend / Self-hosted Server:** `apps/server` (Node HTTP server: `/api/execute` cho C++17 & Python, `/api/tutor`, `/api/syncOutbox`, `/api/syncState`, `/api/admin/overview`, `/api/admin/audit`).
- **3-Project Firebase:** `cmsn-12345` (Auth/Identity), `recording-1f600` (Content), `z10t1-1234` (Auxiliary/Analytics).
- **Offline-first Sync:** Outbox pattern (`packages/sync-engine`, `packages/database`, `packages/postgres-sync`) với idempotency ledger và conflict resolution.

## 2. Những module đã được kiểm chứng bằng test thật
- `packages/core`: Verdict scoring, compiler args, `generateConstraintTests`, `generateTestsFromProblem` (`vitest`).
- `packages/curriculum`: 19-part C++17 lessons + Python 3.15+ lessons + prerequisite graph (`vitest`).
- `packages/stl-docs` & `packages/visualization-engine`: Biên dịch thật toàn bộ C++17 snippets qua toolchain (`vitest`).
- `packages/postgres-sync`: PGlite real Postgres engine integration tests (`vitest`).
- `packages/native-core`: Rust unit + real `g++` C++17 compile/timeout/cancel/cache integration tests (`cargo test`).
- `apps/server`: Auth token verification, Judge contract (C++17 & Python), Admin RBAC 403/200/201 (`vitest`).

## 3. Hạng mục còn mở cho các đợt phát triển tiếp theo
1. Gộp toàn bộ `KnowledgeView` external problems và `BuiltinProblem` thành một Unified Problemset duy nhất (`sourceType: "builtin" | "external"`).
2. Mở rộng thêm interactive simulations trong `packages/visualization-engine` và bài học 19 phần chuyên sâu cho các chủ đề còn lại trong `seed-extra.ts`.
3. Đóng gói container sandbox (`nsjail`/`isolate`/seccomp) cho Online Judge cloud multi-tenant.
