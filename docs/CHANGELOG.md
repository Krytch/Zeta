# CHANGELOG.md — CP Learning Studio

## [Unreleased] — 2026-12-15
### Added
- **Zeta Wiki C++/Python:** 83 chương blueprint (46 C++, 37 Python) + 7 bài seed = 90 bài; có `chapterVi`/`chapterOrder`, trace, visualization, liên kết prerequisite/related theo thứ tự chương và kiểm tra chất lượng publish.
- **Wiki Workspace:** cây danh mục sắp theo chương, breadcrumb/TOC động, tìm kiếm/tag, bookmark/đã xem gần đây, autosave bản nháp, preview, publish, revision history, liên kết bài học/bài tập metadata.
- **Markdown renderer:** tô màu cú pháp C++/Python, LaTeX dạng text an toàn, bảng, ảnh, sơ đồ Mermaid dạng source, liên kết wiki nội bộ `[[id|nhãn]]`, và TOC bỏ qua code fence.
- **Wiki regression tests:** kiểm tra catalog/chapter/link/store/flow và renderer (`wiki.test.ts`, `store.test.ts`, `markdown.test.ts`).

### Fixed
- Bỏ directive ESLint tới rule `react-hooks/exhaustive-deps` không được cài đặt trong repo; `npm run lint` pass.
- Dùng `formatMath` xử lý `\sqrt{x}` đơn giản thành `√x`, tránh ngoặc thừa trong preview.

## [Unreleased] — 2026-12-10
### Added
- **Bilingual VI/EN Mode:** Thêm `apps/desktop/src/i18n.ts`, `i18n.test.ts`, nút chuyển `VI / EN` trên Topbar (`App.tsx`), và nối sang `HomeView`, `SettingsHubView`, `ExercisesView`, `IDEView`, `WikiView`, `MapsetView`, `StlView`, `LessonView`.
- **3-Project Firebase Config:** Cập nhật `.env.example`, `apps/desktop/.env.example`, `apps/desktop/src/adapters/firebase.ts` (`FIREBASE_PROJECTS` cho `cmsn-12345`, `recording-1f600`, `z10t1-1234`).
- **Constraint Test Generator:** Thêm `packages/core/src/test-generator.ts` + unit tests (`test-generator.test.ts`), tích hợp nút sinh test (`random` / `boundary` / `special`) vào `IDEView.tsx`.
- **Admin Dashboard & Server RBAC:** Thêm `apps/desktop/src/views/AdminView.tsx`, endpoint `GET /api/admin/overview` và `POST /api/admin/audit` trong `apps/server/src/index.ts` kèm `authorizeAdmin` (`ADMIN_UIDS`) và integration test.
- **Docker Sandbox Hardening:** Bổ sung `no-new-privileges`, `cap_drop: ALL`, `pids_limit`, `mem_limit`, `tmpfs` cho service `server` trong `infrastructure/docker/docker-compose.yml`.
- **Docs Suite:** Thêm `PROJECT_STATUS.md`, `IMPLEMENTATION_PLAN.md`, `ARCHITECTURE.md`, `DATABASE_SCHEMA.md`, `FIREBASE_SETUP.md`, `SECURITY.md`, `TESTING.md`, `KNOWN_ISSUES.md`.

### Fixed
- Sửa lỗi encoding chuỗi tiếng Việt trong `buildJudgeTestResult` (`packages/core/src/index.ts`).
