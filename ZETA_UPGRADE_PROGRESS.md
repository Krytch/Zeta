# ZETA Upgrade Progress

## Cập nhật thực tế 2026-12-16 — Brand Identity + audit verification

- **IMPLEMENTED — Brand concept and winning mark:** đã giữ Concept A “Zeta code path” làm nhận diện duy nhất; tài liệu đánh giá tại `docs/brand/BRAND_CONCEPTS.md`.
- **IMPLEMENTED — Central brand component:** `apps/desktop/src/components/brand/BrandMark.tsx`; shell topbar dùng component thay cho `<img>` brand tách rời.
- **IMPLEMENTED — Primary logo asset:** `apps/desktop/public/brand/zeta-logo.svg`, cùng bộ mark/horizontal/vertical/monochrome/light existing assets.
- **IMPLEMENTED — Icon integration:** Lucide registry/AppIcon tiếp tục dùng cho top nav và được mở rộng sang bookmark + dashboard quick actions; Wiki/Exercises không còn nút bookmark bằng Unicode sao.
- **IMPLEMENTED — Brand/design docs:** `docs/brand/BRAND_GUIDELINES.md`, `ICON_SYSTEM.md`, `DESIGN_SYSTEM.md`.
- **IMPLEMENTED — Lint scope:** `eslint.config.js` bỏ `**/.venv/**` khỏi lint vì `.venv` chứa Python tooling/vendor code, không phải source dự án.
- **VERIFIED — `npm run typecheck`:** PASS.
- **VERIFIED — Targeted ESLint brand files:** PASS.
- **VERIFIED — `npm run test:ts`:** PASS, 24 files / 150 tests.
- **VERIFIED — `npm run test:rust`:** PASS, 9 unit tests + 5 integration tests.
- **VERIFIED — `npm run build:web`:** PASS.
- **VERIFIED — `npm run build:desktop`:** PASS; tạo NSIS `Zeta_0.1.0_x64-setup.exe` và MSI `Zeta_0.1.0_x64_en-US.msi`.
- **VERIFIED — Asset validation:** SVG XML parses; PNG kiểm tra kích thước 16, 32, 48, 180, 192 và 512 px.
- **BLOCKED — GUI/Tauri visual smoke:** build và artifact thành công nhưng chưa có bằng chứng mắt/thao tác UI/E2E trong phiên này.
- **NOT IMPLEMENTED — Complete phases 03/04/08/10/11/12:** repository hiện có các lát cắt Judge/Submission/Wiki/Problem admin đã audit, nhưng chưa thể xác nhận production-ready end-to-end cho toàn bộ scope rộng của Zeta Phase 03–12.

Cập nhật: 2026-03-13 (local workspace audit)
Workspace: `D:\VibeCoding\Project\CODE` (không phải git repo; có nhiều file cục bộ/chưa commit sẵn có).

## Quy tắc trạng thái

- **IMPLEMENTED**: có thay đổi mã/tài liệu thật trong workspace.
- **VERIFIED**: đã chạy lệnh và có kết quả thực tế.
- **BLOCKED**: thiếu thông tin/môi trường/phụ thuộc.
- **NOT IMPLEMENTED**: chưa làm.

## Phase 01 — Brand Identity & Design System

**Status: PARTIAL (not complete)**

### Implemented

- Tạo bộ SVG brand nền tảng (Zeta mark/logo variants): `apps/desktop/public/brand/zeta-mark.svg`, `zeta-mark-light.svg`, `zeta-mark-mono.svg`, `zeta-logo-horizontal.svg`, `zeta-logo-vertical.svg`, `zeta-logo-compact.svg`, `favicon.svg`.
- Đồng bộ asset public/Tauri: `apps/desktop/public/favicon.svg`, `apps/desktop/public/cz-icon.svg` (legacy path, nội dung Zeta), PNG favicon/icon/app icon, `apps/desktop/public/apple-touch-icon.png`, `apps/desktop/src-tauri/icons/*`.
- Cập nhật metadata/branding: `apps/desktop/index.html`, `apps/desktop/public/manifest.webmanifest`, `apps/desktop/src-tauri/tauri.conf.json`.
- Thêm icon system tập trung (Lucide): `apps/desktop/src/components/icons/registry.tsx`, `apps/desktop/src/components/icons/AppIcon.tsx`.
- Tích hợp bước đầu vào shell: `apps/desktop/src/App.tsx` dùng brand mark asset + `AppIcon` cho top nav; `apps/desktop/src/styles.css` có style icon+label cho nav.
- Sửa một số lỗi mojibake UI/server strings và mapping roadmap Big-O (`packages/knowledge/data/vnoi-roadmap.json` -> `lessonIds: ["complexity"]`).

### Verified (thực tế)

- `npm run typecheck` PASS (2026-03-13).
- `npm run lint` PASS (2026-03-13).
- `npm run test:ts` PASS (18 files, 110 tests) (2026-03-13).
- `npm run build:web` PASS (2026-03-13).

### Not implemented / gaps

- Chưa có 3 concept logo riêng + tài liệu đánh giá chọn concept (hiện tại là chuẩn hóa/refine hướng Zeta hiện có).
- Chưa áp dụng `AppIcon` đồng nhất toàn app (Home/Wiki/Exercises/IDE/Visualizer/Graph/Mapset/STL/Settings/Admin/Auth/empty/error/loading states).
- Chưa có token/design-system tập trung hoàn chỉnh (semantic tokens cho color/spacing/radius/typography/elevation/motion/icon sizes theo spec).
- Chưa tạo `BRAND_GUIDELINES.md`, `ICON_SYSTEM.md`, `DESIGN_SYSTEM.md`.
- Chưa có smoke GUI/Tauri thực tế bằng mắt (chỉ build/type/lint/test).

### Blocked / risks

- Workspace không phải git repo: không có baseline diff sạch để audit thay đổi theo git.
- Nhiều file `_tmp_*` và file chỉnh sửa cục bộ sẵn có; cần tránh đụng/rollback nhầm.

## Phase 02 — Architecture & Data Foundation

**Status: AUDIT STARTED / DOC FOUNDATION IMPLEMENTED (not complete)**

### Implemented (this phase start)

- Đã audit thực tế các boundary chính:
  - Frontend desktop/web: `apps/desktop/src/App.tsx`, `apps/desktop/src/adapters/platform.ts`, `apps/desktop/src/adapters/firebase.ts`.
  - Backend API: `apps/server/src/index.ts`, `apps/server/src/auth.ts`, `apps/server/src/judge.ts`.
  - Shared contracts/domain: `packages/shared-types/src/index.ts`, `packages/core/src/index.ts`, `packages/config/src/index.ts`.
  - Sync: `packages/sync-engine/src/index.ts`, `packages/sync-engine/src/firebase.ts`, `packages/sync-engine/src/http.ts`, `packages/postgres-sync/src/index.ts`, `packages/postgres-sync/src/schema.ts`.
  - Local DB/Rust: `packages/database/migrations/*.sql`, `packages/database/src/index.ts`, `apps/desktop/src-tauri/src/lib.rs`, `packages/native-core/*`.
  - Firebase rules/functions scaffold: `infrastructure/firebase/firestore.rules`, `infrastructure/firebase/functions/src/index.ts`.
- Tạo tài liệu nền tảng Phase 02 dựa trên code thực tế:
  - `ZETA_ARCHITECTURE.md`
  - `ZETA_DATA_MODEL.md`
  - `ZETA_API_CONTRACTS.md`
  - `ZETA_SYNC_ARCHITECTURE.md`

### Verified (this phase start)

- `npm run typecheck` PASS (sau sửa mojibake/khôi phục validate sync push).
- `npm run lint` PASS.
- `npm run test:ts` PASS (18/18 files, 110/110 tests).
- `npm run build:web` PASS.

### Not implemented (Phase 02 remaining)

- Chưa chuẩn hóa đầy đủ module boundaries/dependency direction bằng refactor code (mới audit + tài liệu).
- Chưa mở rộng schema/contracts cho đủ domain entities Phase 02 (Users/Profiles/Roles/Permissions/ProblemTags/TestCases/Subtasks/SubmissionResults/Wiki* revisions/categories/Contests/Notifications/AuditLogs...) vào SQLite/Rust/Postgres/API theo một migration có kiểm chứng.
- Chưa hiện thực đầy đủ Firebase 3-project client separation trong runtime code (config có khai báo env; runtime sync/auth hiện chủ yếu dùng main project config + sync endpoint).
- Chưa có migration runner/versioned migration strategy thống nhất cho Postgres + SQLite + Rust embedded schema (hiện có SQL migrations TS + schema embedded Rust).
- Chưa có cơ chế sync conflict UI/merge workflow đầy đủ; hiện có policy/outbox cơ bản.
- Chưa chạy `npm run test:rust`, `npm run build:desktop` trong lượt này.

### Next concrete step

1. Hoàn tất Phase 01 docs (`BRAND_GUIDELINES.md`, `ICON_SYSTEM.md`, `DESIGN_SYSTEM.md`) và áp dụng icon system toàn bộ view chính.
2. Phase 02 code foundation: chuẩn hóa API response/error contract + bổ sung domain types/migration plan an toàn (additive, không phá dữ liệu) cho các entity còn thiếu.
3. Chạy verify bổ sung: `npm run test:rust`, `npm run build:desktop` (nếu môi trường sẵn sàng), smoke web.

## Phase 05 — Judge Engine (real execution)

**Status: IMPLEMENTED / VERIFIED (local-subprocess only)**

### Implemented

- Language registry tập trung: `apps/server/src/language-registry.ts` (`cpp17`, `cpp20`, `python3`, `java`) với probe runtime thật và cache theo env.
- Judge subprocess: `apps/server/src/judge.ts` — compile/run C++/Python/Java, timeout, output cap, cleanup temp dir, diagnostics, `executeBatchRemote` biên dịch một lần và chạy nhiều test.
- Queue in-memory: `apps/server/src/queue.ts` — enqueue/idempotency, health, worker, trạng thái `QUEUED/RUNNING/DONE/ERROR`, subscribe cho persistence/audit.
- Endpoints async: `POST/GET /api/judge/submissions`, `GET /api/judge/languages`, `GET /api/judge/health`; `POST /api/execute` giữ cho chạy đơn lẻ.
- Cảnh báo rõ: đây là educational subprocess, **không phải sandbox đa người dùng**.

## Phase 06 — Submission, Scoring & Review

**Status: IMPLEMENTED / VERIFIED (backend + history/detail UI; managed hidden tests available; no secure sandbox)**

### Implemented

- `apps/server/src/submissions.ts`: `SubmissionStore` server-owned với create/get/list/rejudge/report/resolve, idempotency theo `userId + clientRequestId`, dedupe cửa sổ ngắn, persistence JSON atomic (`.data/submissions.json`, có thể đổi bằng `JUDGE_SUBMISSIONS_FILE`), tự đánh dấu `ERROR/SE` khi server restart giữa chừng.
- Lưu đầy đủ: submission id, user id, problem id/version, language, source, timestamp, verdict, score/scorePercent/maxScore, runtime, memory (khi adapter báo), test summaries, compile output, judge version, judge-config snapshot, timeline, rejudge links.
- Phân quyền source: list projection không có source; detail chỉ owner hoặc admin; admin lấy từ `ADMIN_UIDS` server-side, không tin role từ client.
- Official submission dùng test tin cậy phía server: resolve problem từ managed catalog trước, fallback `BUILTIN_PROBLEMS` (version 1); chấm bằng test + subtask thật; problem không tồn tại/chưa publish trả `404`; test/expected do client gửi bị bỏ qua; `problemVersion` do server gán (không tin client).
- Scoring dùng chung `packages/core/src/index.ts`: partial/proportional, subtask, dependency (chặn + phát hiện cycle), weight, custom checker fraction, validate tổng điểm ≤ `maxPoints`, verdict `PARTIAL`.
- Rejudge policy: tạo submission mới qua `rejudgeOf`, dùng lại source + problem version + test set + judge config snapshot; ghi `rejudgeIds` và timeline; audit entry.
- Admin review: `GET /api/admin/submissions`, `GET /api/admin/judge/errors`, `GET /api/admin/reports`, `POST /api/admin/reports/:id/resolve`; report submission/testcase từ owner hoặc admin.
- UI: `apps/desktop/src/views/SubmissionsView.tsx` (filter verdict/language/problem, sort, phân trang, detail verdict/score/runtime/memory/source/test-group/compile/timeline/rejudge) + helper test `submission-format.test.ts`; IDE có nút “Nộp bài (server)” khi mở bài và đã cấu hình `VITE_API_BASE_URL`.
- Contract chia sẻ: `Verdict`, `ScoringPolicy`, `ScoringConfig`, `SubmissionStatus`, `OnlineSubmission`, `SubmissionListItem` trong `packages/shared-types`.
- Sửa khởi động server thật (trước đó `dev:server`/`start:server` crash trên Node 24): dùng `--experimental-transform-types` (thay strip-only) và thêm đuôi `.ts` cho relative import trong `packages/core`, `packages/curriculum`, `packages/sync-engine`, `packages/postgres-sync` để Node ESM resolve được.

### Verified (2026-12-13)

- `npm run typecheck` PASS.
- `npm run lint` PASS.
- `npm run test:ts` PASS (20 files, 132 tests), gồm AC/WA/CE/RE/TLE, partial/subtask/dependency/MLE scoring, idempotency, source access 403, rejudge (kể cả rejudge sau khi store rehydrate từ JSON, và rejudge managed problem theo đúng version lịch sử), report/resolve, unknown problem 404, validation problem/testcase/subtask.
- `npm run build:web` PASS.
- E2E smoke thật (server `127.0.0.1:8787` + web `127.0.0.1:5173`): nộp `p-sum-ab` bằng g++ thật → `202`, chấm 10 test tin cậy → `AC`, `100/100 (100%)`, runtime ~3.8s; list projection không chứa `source`; UI “Bài nộp” hiển thị bảng lịch sử, detail source, 10 dòng test và timeline đúng.
- Managed-catalog smoke qua `optionsFromEnv` + HTTP thật: tạo problem có 1 sample + 1 hidden test, public detail không lộ input/expected ẩn, nộp C++ → `AC` 100% (2 test), rejudge → `AC`, health báo `problemCount: 1`.

### Not implemented / gaps

- Chưa có sandbox bảo mật (`docker`/`isolate`/`nsjail` unavailable); không được quảng cáo là multi-tenant an toàn.
- Managed problem catalog mới có HTTP admin API + JSON persistence; chưa có desktop CRUD UI, chưa có schema Postgres/SQLite/Drizzle, chưa có nhập test hàng loạt/import ZIP.
- Chưa có schema submission bền vững trong Postgres/SQLite; hiện là JSON snapshot + queue in-memory.
- Chưa đo memory/MLE từ subprocess local; verdict MLE có trong scoring contract nhưng adapter hiện không báo memory.
- Chưa chạy `npm run test:rust`, `npm run build:desktop`, `npm run test:emulators`, smoke GUI/Tauri trong lượt này.
- Phase 03 (auth ecosystem) và Phase 07 (programming wiki) vẫn chưa hoàn tất; Phase 04 mới xong lát cắt server-side.

### Next concrete step

1. Phase 04 (tiếp): desktop admin CRUD UI cho problem/testcase, import test hàng loạt, schema Postgres/SQLite + migration cho problem revision/testcase ẩn.
2. Phase 03: chuẩn hóa auth ecosystem (Firebase projects, session/token refresh, role lấy từ server allow-list) và smoke luồng đăng nhập.
3. Phase 07: audit Wiki/curriculum, knowledge track C++/Python, article metadata/provenance + Vietnamese explanation gốc, search/navigation/quality checks.

## Phase 04 — Problemset / OJ Management (partial)

**Status: SERVER-SIDE SLICE IMPLEMENTED / VERIFIED (admin HTTP + version history; no desktop CRUD UI, no DB schema)**

### Implemented

- `apps/server/src/problem-store.ts`: `ProblemStore` quản lý problem revision server-side với `id`, `version`, statement/limits/difficulty/tags, `tests[]` (`hidden` mặc định `true`), `scoring` (subtasks, `dependsOn`, `partial`, `maxPoints`, `policy`, `checker`), audit actor/timestamps.
- Validation: id pattern, test id unique, test size/total caps, subtask phải tham chiếu test tồn tại, tổng điểm subtask ≤ `maxPoints`, difficulty/policy enum, tags/limits bounds; lỗi map `400/404/409`.
- Versioning: mỗi lần update tăng `version`, giữ history có giới hạn (`maxHistory`, mặc định 50) để rejudge đúng revision; publish/unpublish qua `published` (mặc định `false`).
- Public projections: `GET /api/problems` chỉ published; `GET /api/problems/:id` chỉ trả samples (`hidden: false`), không bao giờ trả input/expected ẩn.
- Admin API: `GET/POST /api/admin/problems`, `GET/PUT /api/admin/problems/:id`; chỉ `ADMIN_UIDS` server-side; mọi create/update ghi audit; body limit 8 MB cho test lớn.
- Official judging: `resolveJudgingProblem` ưu tiên managed catalog, fallback built-in; server gán `problemVersion`; `POST /api/submissions` bỏ qua test/version do client gửi.
- Persistence: JSON atomic `.data/problems.json` (`PROBLEMS_FILE`), load/save cả history; health endpoint báo lỗi persistence.
- Rejudge sau restart: `SubmissionStore` nhận resolver, tìm đúng problem revision (kể cả đã unpublish) từ catalog/history trước khi dùng built-in.

### Verified (2026-12-13)

- `npm run typecheck`, `npm run lint`, `npm run test:ts` (20 files, 132 tests), `npm run build:web` PASS.
- `apps/server/src/problem-store.test.ts` (7 tests): public/admin projection, hidden-test leakage, version/history, unpublish, validation, persistence reload, built-in fallback/shadowing.
- Integration tests: admin-only create, public detail ẩn test, submit managed problem AC 2 test, update → version 2/WA, rejudge giữ version 1/AC, rejudge managed sau restart.
- Smoke thật qua `optionsFromEnv` + HTTP: create → public detail → C++ submit AC 100% → rejudge AC → `problemCount: 1`.

### Not implemented / gaps

- Chưa có desktop/admin CRUD UI cho problem/testcase; hiện chỉ HTTP API.
- Chưa có schema Postgres/SQLite/Drizzle cho problems/testcases/revisions.
- Chưa có import/export ZIP, bulk test upload, test generator, hay checker plugin thật (checker hiện là tên cấu hình dùng scoring fraction).
- File JSON phù hợp single-process; chưa an toàn cho multi-instance concurrent writes.

### Next concrete step

1. Desktop admin view cho problem/testcase (form, samples/hidden tests, publish toggle, version diff).
2. Schema + migration thật (SQLite local, Postgres self-hosted) và chuyển `ProblemStore` sang repository interface.
3. Bulk import/export testcases + validate end-to-end với official submission/rejudge.
