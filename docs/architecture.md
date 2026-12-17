# ARCHITECTURE.md — CP Learning Studio

## Tổng quan Hybrid Monorepo
- **Frontend (Web/PWA & Desktop UI):** `apps/desktop/src` (React 19, TypeScript strict, Vite 7, Monaco Editor, design system Zeta trong `styles.css`, i18n `VI/EN` trong `i18n.ts`).
- **Desktop Native Shell:** `apps/desktop/src-tauri` (Tauri 2) gọi `packages/native-core` (Rust) để thực thi C++17 / Python cục bộ và lưu trữ SQLite.
- **Self-hosted Server:** `apps/server` (Node HTTP server cho `/api/execute`, AI gateway, và optional PostgreSQL sync).
- **Shared Packages:**
  - `packages/shared-types`: Contracts TypeScript dùng chung.
  - `packages/core`: Domain logic, verdict scoring, compiler args, `generateConstraintTests`.
  - `packages/curriculum`, `packages/knowledge`, `packages/stl-docs`, `packages/problems`, `packages/visualization-engine`.
  - `packages/database`, `packages/sync-engine`, `packages/postgres-sync`.
