# PROJECT_AUDIT.md — CP Learning Studio (concise)

Date: 2026-12-06 (local workspace audit). Workspace is not a git repo; changes are uncommitted.

## 1. Stack (verified)

- Monorepo (npm workspaces): `apps/desktop` (React 19 + Vite 7 + Monaco + Tauri 2), `apps/server` (Node HTTP judge/AI/sync), `packages/*` (shared-types, core, config, curriculum, stl-docs, knowledge, visualization-engine, sync-engine, database, native-core Rust, ai-tutor, assessment, learning-engine, postgres-sync).
- Desktop shell: `apps/desktop/src-tauri` (Tauri 2, Rust) invoking `native-core` executor; DB/storage via Tauri commands.
- Web/PWA: same frontend build (`build:web`), `public/sw.js` caches shell only; browser preview uses localStorage + optional remote judge (`VITE_API_BASE_URL`) and Firebase.
- Data: SQLite (desktop, migrations in `packages/database`), Firebase Auth/Firestore/Functions (cloud), Postgres/Drizzle option (`packages/postgres-sync`, server).
- Tests/build: `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm run test:ts` (14 files/94 tests passing per checkpoint), `npm run test:rust` (14 tests), `cargo check -p cp-learning-studio`, `npm run build:web/functions`.

## 2. What works (existing)

- Navigation/views: Dashboard, Curriculum, Knowledge hub, Visualizer, Graph, STL docs, IDE C++17, Notes, Assessment, AI Tutor, Analytics, Toolchain, Sync, Settings (`App.tsx`).
- Curriculum: 23 lessons (3 full + 20 blueprint/extra) with 19-step structure, C++17 code, prerequisites/edges, validation (`packages/curriculum`).
- Knowledge hub: 9784 normalized entries from snapshots (CSES 400, VNOI 4506, Chuyentin 4638, roadmap 26/126, alg0 51, VisuAlgo 26, native/STL/room). Search, filters, source/provenance UI (`packages/knowledge`, `KnowledgeView`).
- Visualization: 15 deterministic trace visualizers (sort/search/graph/DP/math/Fenwick) with player (`packages/visualization-engine`, `VisualizerView`).
- IDE: Monaco editor, compile/run via desktop Tauri executor or remote `/api/execute`, save projects/tests to SQLite/localStorage, basic verdict (AC/WA/CE/TLE/cancelled), diagnostics table, progress event on accepted (`IDEView`, `platform.ts`).
- Native executor: temp workdir, cached compile, timeout/cancel/output cap, diagnostic parsing, job isolation hooks (`packages/native-core/src/executor.rs`).
- Sync: outbox model, idempotency/conflict policies, Firebase drain/pull, self-hosted sync endpoints (`sync-engine`, `adapters/firebase.ts`, server).
- Settings/Toolchain/Sync/Notes/Assessment/Analytics/Tutor views exist and are wired to adapters.

## 3. Gaps vs new request (main)

- IA/nav does not match requested structure (needs Home/Wiki[Graph+Bách khoa]/STL/Bài tập/IDE/Visualizer/Settings; remove separate Notes/Check/Progress; merge Toolchain/Sync into Settings).
- Wiki/lesson content is not "VNOI-style full-depth" for all topics; images/provenance-safe media pipeline absent; roadmap not fully VNOJ-shaped product surface.
- STL has 13 topics only; needs 75+ more samples including starter/hard/classic.
- Exercises: no 130+ built-in graded problems with >=10 tests each and % scoring; external links not curated as 50+ verified set; no submission grading by test suite.
- IDE/judge: no multi-test runner UI, no % score, no MLE/RE-specific verdict mapping in UI, no line-level click-to-line UX beyond diagnostics list, no Python mode, no simulation-settings panel, compile/run UX needs consolidation.
- Visualizer: 15 algorithms only (needs 150+ catalog/coverage plan), limited options/editable tests.
- No Python mode (separate language mode, Python 3.15+ target, own roadmap/wiki/exercises/graph/links/runner).
- No DS API / Firebase `cmsn-12345` config wiring (must be env-only; secrets must not be committed).
- UI is functional but not the requested compact ELP-like dynamic style.

## 4. Risks / constraints

- Secrets were provided in chat (DS key, Firebase config). Must NOT be committed or exposed to client bundles/logs/docs; use env vars only.
- External content licensing: metadata+links+original Vietnamese explanations only; no full problem statements/editorials/wiki copies; no VisuAlgo assets.
- Local execution is educational subprocess only; remote judge also not a hardened sandbox.
- Large catalog/content expansion must avoid bundle/perf regressions (lazy-load, snapshot/data splitting).
- Browser preview/browser-MCP smoke had 502 in tool but HTTP 200 via shell; verify with real commands.

## 5. Reuse-first decision

Keep existing stack (React/Vite/Tauri/Rust/SQLite/Firebase/outbox). Implement incrementally: refactor IA first, then content/judge/python in vertical slices, preserving passing tests and existing data paths.
