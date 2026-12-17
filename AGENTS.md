# AGENTS.md — CP Learning Studio

Instruction file for coding agents working in this repository. Read it before editing.

## What this repo is

Cross-platform competitive-programming learning platform, Vietnamese-first:

- Desktop: Tauri 2 + Rust + React + TypeScript + Vite + Monaco (Windows 10/11).
- Web/PWA: same React frontend, Firebase or self-hosted sync.
- Content packages: `packages/curriculum`, `packages/stl-docs`, `packages/knowledge`, `packages/visualization-engine`.
- Data: SQLite (desktop), Firebase (primary cloud), PostgreSQL/Drizzle (self-hosted).
- Docs: `docs/` (architecture, milestones, deployment, database, curriculum).

## Commands (verified from `package.json`)

```bash
npm run typecheck          # tsc --noEmit
npm run lint               # eslint --max-warnings 0
npm run format             # prettier --write .
npm run format:check       # prettier --check .
npm run test:ts            # vitest run
npm run test:rust          # cargo test -p native-core
npm run test               # test:ts + test:rust
npm run build:web          # web/PWA bundle
npm run build:desktop      # Tauri desktop build
npm run build:functions    # Firebase Functions (tsc)
npm run test:emulators     # Firestore rules + Functions emulator
npm run build:windows      # Windows artifacts (NSIS/MSI/ZIP + SHA256SUMS)
```

Run the narrowest test first, then the broadest practical suite. Report exact commands and results.

## Hard rules

1. Do not expose service-role keys, server secrets, or Firebase Admin credentials to client code, logs, or docs. Identify env vars by name only.
2. All client writes to cloud state go through the outbox/idempotent `syncOutbox` path. Never add direct client Firestore writes.
3. External content: store factual metadata + provenance + original Vietnamese explanation only. Never mirror full problem statements, editorials, wiki articles, or VisuAlgo client assets. Link and cite.
4. Local C++ execution is an educational subprocess, not a security sandbox. Keep cancellation, timeout, output caps, cleanup, and diagnostics.
5. Preserve user changes. No destructive git operations, no rewrite of uncommitted work, no deployment/publishing without explicit authorization.
6. Never fabricate tool output, test results, citations, or completed work. Claim only what fresh evidence supports.

## Conventions

- TypeScript strict; no `any` escape hatches; explicit contracts in `packages/shared-types`.
- Vietnamese UI copy, accent-free search via `normalizeVietnamese`.
- Comments explain _why_, not _what_. Keep surrounding style and naming.
- Tests derive from behavior and contracts, not from implementation shape.
- Update `docs/` in the same change as behavior and API changes.
- Snapshot data lives in `packages/knowledge/data/*.json`; ingest with `infrastructure/scripts/sync-knowledge.mjs`.

## Installed skill pack

Forge Coding Skills v1.0 (MIT) is installed at `.opencode/skills/`. Load a skill by ID when its task matches. Workflow recipes: `forge-workflows`.

| Area                   | Skill IDs                                                                                                                                                           |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Core workflow          | `brainstorming`, `planning`, `repo-analysis`, `implementation`, `debugging`, `testing`, `code-review`, `verification`, `refactoring`                                |
| Architecture & design  | `architecture`, `frontend-engineering`, `ui-ux-design`, `backend-api`, `database-engineering`                                                                       |
| Languages & algorithms | `cpp-engineering`, `python-engineering`, `competitive-programming`, `data-structures-algorithms`, `python-data-science`                                             |
| AI & security          | `ai-ml-engineering`, `security-review`, `prompt-engineering`                                                                                                        |
| Delivery & operations  | `performance-engineering`, `git-workflow`, `documentation`, `devops-release`, `dependency-management`, `accessibility`, `agent-orchestration`, `technical-research` |

Default loop for a code change: `repo-analysis` → `planning` → `implementation` → `testing` → `verification`. Use `debugging` before any fix. Use `verification` before claiming completion.
