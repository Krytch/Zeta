# TESTING.md — CP Learning Studio

## Các lệnh kiểm thử thực tế (từ `package.json`)
- `npm run typecheck` — kiểm tra kiểu TypeScript toàn repo (`tsc -p tsconfig.json --noEmit`).
- `npm run lint` — kiểm tra ESLint (`--max-warnings 0`).
- `npm run test:ts` — chạy Vitest cho toàn bộ packages, server, và desktop i18n.
- `npm run test:rust` — chạy `cargo test -p native-core` (unit + integration compile/run C++17).
- `npm run build:web` — kiểm tra Vite production bundle.
- `npm run test:emulators` — kiểm tra Firestore rules & Firebase Functions trên Emulator (cần Firebase CLI + Java).

## Kiểm thử riêng Zeta Wiki (2026-12-15)
- `npx vitest run packages/knowledge/src/wiki.test.ts apps/desktop/src/wiki/store.test.ts apps/desktop/src/wiki/markdown.test.ts` — catalog/chapter/link, flow create→draft→preview→publish→search→bookmark→related problem, tokenize/LaTeX/TOC. Kết quả gần nhất: 3 files, 13 tests PASS.
- `npm run test:ts` — toàn bộ TS. Kết quả gần nhất: 24 files, 149 tests PASS.
- `npm run format:check` — hiện FAIL với 87 file do formatting drift có sẵn; không auto-format toàn repo trong slice này.
- Chưa có browser E2E cho flow wiki; kiểm thử hiện ở mức domain/store + renderer contract.
