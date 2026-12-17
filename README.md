# CP Learning Studio

Nền tảng học C++ / Competitive Programming **một kiến trúc, ba phân phối**:

- **Desktop (Windows 10/11 trước)**: Tauri 2 + Rust + React + TypeScript + Monaco, SQLite offline-first, biên dịch/chạy C++17 thật bằng compiler locally.
- **Web/PWA**: dùng chung contracts, giáo trình, outbox và business logic; localStorage bền vững, đồng bộ Firebase, service worker và remote judge qua server tự host.
- **Self-hosted**: server Node cho judge/gia sư AI + sync outbox + cấu hình tĩnh/PWA; PostgreSQL/Drizzle là adapter tùy chọn, dùng chung policy với Cloud Function.

Cloud mặc định là **Firebase** (Auth/Firestore/Functions). Mọi ghi của client đi qua Cloud Function `syncOutbox`; direct Firestore write bị tắt theo mặc định. Không service-role credential hay API key provider nào được đưa vào bundle/source control.

## Trạng thái đã giao

Đã implement và kiểm chứng locally:

- Strict TypeScript monorepo: `npm run typecheck`, **94 Vitest tests / 14 files** (gồm server test biên dịch C++17 thật bằng g++, Postgres provider chạy trên PGlite, knowledge catalog và visualizer trace).
- **13 Rust tests** cho SQLite/WAL/FTS5/backup, toolchain, diagnostics, timeout/cancel/cache và chạy C++17 thật.
- Firebase connector: Auth REST (sign-in/sign-up/refresh), Cloud Function push, Firestore pull preview, outbox drain có idempotency/retry/conflict; Firebase rules và `syncOutbox` đã qua emulator (5+5 tests).
- Giáo trình tiếng Việt **23 bài / 19 bước mỗi bài**, modules A, B, D–L từ nền tảng tới ADVANCED/EXPERT, knowledge graph canvas tương tác, search accent-free, problems và reference whitelist. Toàn bộ snippet C++17 đã qua `g++ -std=c++17 -fsyntax-only`.
- STL docs browser: 13 chủ đề, search tiếng Việt không dấu, snippet C++17 biên dịch được. Xem `docs/curriculum.md`.
- Thư viện tri thức hợp nhất: **9.784 entry / 9 nguồn** — giáo trình, STL, 126 chủ đề VNOI Roadmap, 400 CSES, 9.144 bài VNOI/Chuyên Tin OJ, 51 thuật toán alg0, 26 mô-đun VisuAlgo, liên kết ELP; search accent-free, lọc theo nguồn/chuyên mục/level, tab Nguồn & bản quyền.
- Engine mô phỏng: **15 visualizer** (sắp xếp, tìm kiếm, đồ thị, DP, số học, Fenwick) sinh trace tất định; player play/pause/step/scrub/speed, highlight code và biến; mọi snippet C++17 được test biên dịch thật.
- UI: dashboard, curriculum, lesson, IDE Monaco, notes FTS5, kiểm tra thích ứng, gia sư AI, analytics, settings, toolchain, sync/outbox, knowledge hub, visualizer; light/dark theme lưu theo field version.
- Server tự host: `/api/health`, `/api/execute` (educational subprocess judge), `/api/tutor` (OpenAI-compatible/Gemini, key chỉ ở server), `/api/syncOutbox` + `/api/syncState` (PostgreSQL tùy chọn), Firebase ID token verification không cần service key.
- PWA: manifest, icon, runtime-cache service worker, registration chỉ trên browser/secure origin; không intercept `/api/` hay Firebase traffic.
- Build Windows reproducible: NSIS **4.40 MiB**, MSI **6.07 MiB**, portable ZIP **5.47 MiB**, web ZIP **1.55 MiB** (đều build lại sau thay đổi cuối).

Chưa kiểm chứng / chưa làm: Firebase live project và deploy Cloud Function, Docker image/compose (Docker không có ở máy này), Postgres server thật/TLS (adapter đã test fake pool + 5 test trên PGlite engine thật), AI provider thật (không có API key), cài installer trên máy sạch, signing/updater, CI trên GitHub, migration tự động SQLite→Firestore, auto-merge conflict nâng cao (đã có diff field-level theo yêu cầu), theo dõi submission tự động trên các OJ và API phòng ELP (chỉ liên kết). Rules/Function emulator đã chạy locally. `npm audit` sạch ở root và functions; riêng dev tooling emulator (`infrastructure/firebase`) còn advisory transitive không có fix không-breaking và không nằm trong bundle. Xem `docs/milestone-2.md` và `docs/milestone-1.md`.

## Bắt đầu nhanh

Yêu cầu: Node ≥ 22, npm ≥ 10, Rust stable (MSVC trên Windows), Python 3, g++ (MSYS2 UCRT64 khuyến nghị). Tauri tự tải WiX binaries khi build MSI.

```powershell
npm install
# Nếu npm chặn postinstall của esbuild:
npm approve-scripts esbuild --allow-scripts-pin

npm run typecheck
npm run test:ts
npm run lint
npm run format:check
npm run build:functions
npm run test:emulators   # cần Java 21+; 5 rules + 5 Function tests
cargo test -p native-core
npm run build:web

# Server tự host (judge + AI gateway + self-hosted sync), optional:
npm run dev:server

# Desktop + NSIS + MSI + portable:
powershell -NoProfile -ExecutionPolicy Bypass -File infrastructure/scripts/build-windows.ps1 -Portable
```

Chạy UI web ở `http://127.0.0.1:5173`: `npm run dev:web -w @platform/desktop`. Browser preview dùng localStorage và có Firebase/PWA; **không giả lập SQLite hay biên dịch local**. Remote judge chỉ bật khi đặt `VITE_API_BASE_URL`; khi đó browser gửi source tới server có timeout/output limit thật và vẫn được dán nhãn educational subprocess, không phải sandbox bảo mật.

Build web production: `npm run build:web`, sau đó `npm run preview -w @platform/desktop`. Script Windows cũng tạo `artifacts\cp-learning-studio-web.zip` (nội dung `apps/desktop/dist`) để host trên bất kỳ static server/CDN nào; service worker chỉ cache shell và không intercept `/api/` hay Firebase. Checksum nằm trong `artifacts\SHA256SUMS.txt`.

Chạy desktop dev: `npm run dev` (Tauri). Cần WebView2 Runtime (có sẵn trên Windows 11; cài thêm trên Windows 10 nếu thiếu).

## Cấu trúc

```text
packages/
  shared-types/     contract dùng chung, không dependency runtime
  config/           constants + compiler-profiles.json (nguồn duy nhất TS/Rust)
  core/             outbox, merge policy, compiler args, normalize tiếng Việt
  database/         migrations SQLite + loader Node-only
  curriculum/       23 bài tiếng Việt, graph + layout, problems, search, validation
  stl-docs/         13 chủ đề STL, search accent-free, snippet biên dịch được
  knowledge/        9.784 entry từ 9 nguồn, roadmap/problem catalog, search hợp nhất
  visualization-engine/ 15 visualizer, trace tất định + snippet C++17
  sync-engine/      Firebase Auth/cloud connector + HTTP provider, backoff/retry
  postgres-sync/    Drizzle schema + policy engine + ledger cho self-hosted
  learning-engine/  progress merge
  assessment/       câu hỏi deterministic, adaptive order, prerequisite closure
  ai-tutor/         contract + HTTP gateway; key chỉ nằm ở server
  native-core/      Rust: SQLite, toolchain, executor, diagnostics, Job Object
apps/desktop/       React + Monaco + Tauri/web adapters + PWA
apps/server/        judge + AI gateway + sync endpoints + Firebase token verification
infrastructure/     Windows build, Firebase rules/functions, Docker (chưa verify)
docs/               kiến trúc, DB, phát triển, deploy, Firebase, milestones
```

## Nguyên tắc

1. Không fake compilation, không fake persistence, không silently drop offline writes.
2. Mọi thao tác locally ghi ra outbox có operation ID, entity ID, version, timestamp, idempotency key, retry count.
3. Local execution và remote judge đều là **educational subprocess**, không phải secure sandbox multi-tenant.
4. Mỗi milestone có implementation + tests + build evidence + known limitations.

Chi tiết: `docs/architecture.md`, `docs/database.md`, `docs/development.md`, `docs/deployment.md`, `docs/firebase.md`, `docs/curriculum.md`, `docs/knowledge.md`, `docs/milestone-1.md`, `docs/milestone-2.md`.
