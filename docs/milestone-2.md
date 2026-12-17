# Milestone 2 — Firebase, web/PWA, remote judge, curriculum mở rộng

Milestone 1 giữ nguyên là baseline đã kiểm chứng; tài liệu này ghi nhận phần được làm tiếp theo yêu cầu "làm full hết". Mọi dòng "Xong" đều có bằng chứng locally; những phần không kiểm chứng được liệt kê riêng.

## Phạm vi đã giao

| Hạng mục                                   | Trạng thái      | Bằng chứng locally                                                                                                      |
| ------------------------------------------ | --------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Firebase Auth REST (sign-in/up/refresh)    | Xong (code)     | 5 tests (`packages/sync-engine/src/firebase.test.ts`)                                                                   |
| Cloud Function `syncOutbox`                | Xong (emulator) | build sạch; 5 tests thực trên Auth+Firestore+Functions emulator                                                         |
| Firestore rules                            | Xong (emulator) | 5 rules tests thực trên Firestore emulator                                                                              |
| Outbox drain UI + conflict display/actions | Xong            | SyncView: sign-in/out, push, retry, pull preview, version/policy, field-level server diff, Giữ local/Bỏ local/Thử lại   |
| Safer Firestore rules                      | Xong (design)   | owner read, mọi write qua Function, ledger Admin-only                                                                   |
| Web adapter durable localStorage           | Xong            | settings/project/note/progress/submission/outbox/sync state đều enqueue qua `enqueueLocal`                              |
| PWA shell                                  | Xong            | manifest + sw.js + icon; registration có điều kiện secure origin                                                        |
| Remote judge server                        | Xong (code)     | 10 server tests, g++ thật, timeout/output limit/path guard/CORS/auth                                                    |
| Firebase token verification phía server    | Xong (code)     | verify RS256 với Google certs, không cần service key                                                                    |
| AI tutor gateway + providers               | Xong (code)     | 3 gateway tests; OpenAI-compatible/Gemini ở server, key server-side                                                     |
| Adaptive assessment                        | Xong            | 3 tests; deterministic questions, 60% threshold, prerequisite closure                                                   |
| Curriculum 23 bài / modules A, B, D–L      | Xong            | 6 integrity tests + `g++ -fsyntax-only` cho mọi snippet                                                                 |
| Knowledge graph canvas tương tác           | Xong            | `layoutCurriculumGraph()` deterministic; GraphView pan/zoom/filter/select                                               |
| STL docs browser                           | Xong            | 13 chủ đề, search accent-free, mọi snippet qua `g++ -std=c++17 -fsyntax-only`                                           |
| Thư viện tri thức hợp nhất                 | Xong            | 9.784 entry / 9 nguồn; 26 section + 126 chủ đề roadmap, 400 CSES, 9.144 bài OJ, 51 alg0, 26 VisuAlgo; 12 tests          |
| Engine mô phỏng thuật toán                 | Xong            | 15 visualizer, trace tất định, 22 tests gồm biên dịch C++17 thật; UI play/step/scrub/speed                              |
| ELP rooms & theo dõi submission OJ         | Chưa kiểm chứng | ELP client-rendered cần đăng nhập; OJ chưa có API công khai đã xác minh nên chỉ mở liên kết                             |
| Analytics + settings UI                    | Xong            | progress event thật, field-version settings, theme, backup, auto-sync                                                   |
| IDE submissions + verdict                  | Xong            | AC/WA/CE/TLE/CANCELLED được lưu qua PlatformAdapter                                                                     |
| PostgreSQL/Drizzle self-hosted sync        | Xong (code)     | adapter + Drizzle schema + migrate + 6 fake-pool tests + 5 PGlite engine tests; chưa chạy server Postgres thật qua mạng |
| Self-hosted HTTP sync endpoints            | Xong            | `/api/syncOutbox`, `/api/syncState`, 2 server tests; client provider 2 tests                                            |
| Windows installer rebuild                  | Xong            | NSIS/MSI/portable build lại sau thay đổi cuối                                                                           |
| Firebase live project/deploy               | Chưa kiểm chứng | Không có project credentials; chỉ emulator được chạy                                                                    |
| Docker image/compose                       | Chưa kiểm chứng | Docker không cài; Dockerfile/compose chưa build                                                                         |
| AI provider thật                           | Chưa            | Không có API key; tests dùng fake provider/gateway                                                                      |
| Installers chạy trên máy sạch/signing      | Chưa            | Artifact được build, chưa cài đặt thử, chưa ký                                                                          |
| CI trên GitHub                             | Chưa            | Workflow có job emulator nhưng chưa chạy trên GitHub                                                                    |

## Kết quả kiểm chứng

```text
npm run typecheck                  -> exit 0
npm run test:ts                    -> 14 files, 94 tests passed
npm run lint                       -> exit 0
npm run format:check               -> All matched files use Prettier code style
npm run build:functions            -> tsc sạch (infrastructure/firebase/functions)
npm run build:web                  -> 1129 modules, Monaco worker bundled locally
npm run test:emulators             -> 5 Firestore rules tests + 5 syncOutbox tests passed
npm audit                          -> 0 vulnerabilities (root + infrastructure/firebase/functions)
cargo test -p native-core          -> 9 unit + 5 integration tests passed
cargo check -p cp-learning-studio  -> exit 0
Manual: g++ -std=c++17 -fsyntax-only cho 23 lesson snippets + 13 STL + 15 visualizer snippets -> 0 lỗi
Knowledge: 12 tests -- 9.784 entry, 9 nguồn, snapshot CSES/VNOI/Chuyên Tin, search accent-free
Visualizer: 22 tests -- trace tất định, đúng thuật toán, snippet C++17 biên dịch thật
build-windows.ps1 -Portable        -> build thành công:
  target\release\cp-learning-studio.exe                               (binary chạy trực tiếp)
  artifacts\cp-learning-studio.exe                                    (bản copy standalone)
  target\release\bundle\nsis\CP Learning Studio_0.1.0_x64-setup.exe   (4.40 MiB)
  target\release\bundle\msi\CP Learning Studio_0.1.0_x64_en-US.msi    (6.07 MiB)
  artifacts\cp-learning-studio-portable.zip                           (5.47 MiB)
  artifacts\cp-learning-studio-web.zip                                (1.55 MiB)
  artifacts\SHA256SUMS.txt                                            (checksum 5 artifact)
```

Môi trường: Windows, Node 24.19.0, npm 11.17.0, rustc/cargo 1.97.1 MSVC, g++ MinGW-W64 8.1.0, VS 18 Community (`vcvars64.bat`), JRE 21 cho Firebase emulator. Emulator chạy qua `npm run test:emulators` (Firestore port 8081, Functions port 5002 để tránh port đang chiếm).

## Kiến trúc đồng bộ sau milestone 2

1. Mọi write locally vẫn ghi SQLite/web localStorage + outbox trong cùng thao tác.
2. `drainCloud()` lấy session (Firebase tự refresh ID token), gọi `syncOutbox` theo từng operation due.
3. Backend mặc định là Cloud Function Firebase; nếu đặt `VITE_SYNC_BASE_URL` thì dùng HTTP provider tới server self-hosted. Cùng một wire contract `{ operations, uid } -> { accepted, rejected }`.
4. Backend xác thực identity, từ chối UID mismatch, transaction kiểm tra ledger (`outboxProcessed` cho Firebase / `outbox_processed` cho Postgres), áp policy rồi ghi ledger cùng transaction. Duplicate delivery là ack, không write lại.
5. Accepted → outbox `synced` + `lastSuccessfulSync`; rejected → `conflict` hoặc `failed` với `lastError` và backoff. Conflict giữ lại để xử lý, không silently drop.
6. Conflict UI cho phép giữ local (tăng version có chủ đích), bỏ local hoặc thử lại; version hiện tại/policy/payload hiển thị để người dùng quyết định. Nút “So sánh server” tải document đầy đủ và diff từng field (local vs server); chưa auto-merge progress.
7. Pull Firestore/Postgres là preview read-only đã chuẩn hoá document; ứng dụng không tự merge vào SQLite để tránh ghi đè offline change.

## Giới hạn đã biết

1. Local execution và remote judge đều là **educational subprocess**, chạy với quyền user/server account. Job Object, timeout, output limit và path guard không biến nó thành sandbox multi-tenant; Docker/server chưa hardened (seccomp/AppArmor/read-only FS).
2. Firebase chưa chạy live: Auth REST, connector, Function và rules đã chạy emulator nhưng chưa deploy project thật; session ID token lưu trong localStorage (không phải OS keystore).
3. Direct Firestore writes bị tắt mặc định trong UI. Nếu bật tùy chọn, rules owner-scoped là prerequisite; không commit service-role key.
4. Conflict UI đã có diff field-level theo yêu cầu (tải document server khi bấm “So sánh server”) nhưng không tự merge progress event; người dùng vẫn phải chọn giữ/bỏ local.
5. Firestore/Postgres pull là preview: chưa chọn chiến lược merge tự động nên chưa tự động duplicate nội dung server xuống SQLite.
6. AI provider thật chưa gọi (không có key); tests dùng fake provider/gateway. Tutor chỉ chèn 8 step đầu của lesson vào context để tránh prompt quá dài.
7. Assessment sinh câu từ metadata (title/level/prerequisite), không phải ngân hàng câu hỏi pedagogy đã review; ngưỡng 60% là tham số UI, có thể truyền khác cho `evaluateAssessment`.
8. Giáo trình 23 bài là lộ trình zero→advanced có tính đại diện, không phải bao phủ toàn bộ CP (chưa có interactive, suffix automaton, min-cost flow, NTT, geometry nâng cao...). Reference whitelist là các root đã kiểm tra; từng URL sâu chưa fetch tự động.
9. Docker/signing/updater/CI GitHub/installer trên máy sạch chưa kiểm chứng. `npm audit` sạch ở root và `infrastructure/firebase/functions` (sau khi nâng vitest 5.1.2, firebase-admin 14.5.1, firebase-functions 7.4.0); `infrastructure/firebase` (dev-only emulator test tooling: firebase-tools 15.37.0 + rules-unit-testing 4) vẫn còn advisory transitive chưa có bản vá không breaking — không nằm trong app bundle hay production deploy.
10. Postgres adapter đã test với fake pool + SQL assertions và 5 test chạy trên PGlite (PostgreSQL engine thật compiled to WASM, gồm jsonb/timestamptz/ON CONFLICT/transaction rollback). Chưa chạy server Postgres thật qua mạng, chưa test TLS/auth/pool exhaustion. Self-hosted sync bật khi có `DATABASE_URL`; nếu không có thì endpoint trả 503 rõ ràng.
11. Thư viện tri thức là **metadata index**, không phải bản sao nội dung: không có đề bài/editorial/bài wiki đầy đủ. Snapshot có `fetchedAt` và có thể lệch nguồn; cần chạy lại `sync-knowledge.mjs` để cập nhật. Ánh xạ roadmap → lesson và level 0..7 là heuristic có nhãn.
12. Chưa có theo dõi submission tự động trên CSES/VNOI/Chuyên Tin (chưa xác minh API/robots/quota), và ELP rooms cần đăng nhập + client-rendered nên chỉ liên kết. VisuAlgo/alg0.dev chỉ link-only; không nhúng hay tái sử dụng asset khi chưa có phép.

## Có thể làm tiếp

1. Deploy Firebase rules/indexes/function lên project thật rồi smoke-test với `.env.local` (không commit).
2. Hardening remote judge bằng container riêng, seccomp/AppArmor, non-root, read-only FS, network disabled, per-user quota.
3. Conflict resolution nâng cao: auto-merge progress event có `updatedAt` (diff field-level đã có).
4. Mở rộng ngân hàng câu hỏi do giáo viên review và bổ sung các chủ đề CP nâng cao còn thiếu.
5. Chạy installer trên máy sạch, signing/updater, CI matrix trên GitHub, Docker build và Postgres integration test thật.
