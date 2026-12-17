# PROJECT_STATUS.md — CP Learning Studio

Cập nhật lần cuối: 2026-12-16
Trạng thái tổng thể: **Hoàn thành Phase 1 (Bilingual VI/EN), Phase 2 (Firebase 3-Project Config), Phase 3 (Constraint Test Generator), Phase 04 Zeta Wiki (C++/Python) và bộ Docs vận hành; đang xác minh phần còn lại của hệ thống**

## Zeta brand identity — cập nhật 2026-12-16

- **IMPLEMENTED:** Single winning Zeta mark, centralized `BrandMark` component, Lucide `AppIcon` registry and bookmark icon integration.
- **IMPLEMENTED:** Primary SVG logo alias and centralized brand/design documentation under `docs/brand/`.
- **VERIFIED:** `npm run typecheck`, full `npm run test:ts` (24/24 files, 150/150 tests), `npm run test:rust` (9 unit + 5 integration tests), `npm run build:web`, `npm run build:desktop`.
- **VERIFIED:** Existing PNG/Tauri assets have expected sizes and SVG XML is valid.
- **BLOCKED:** No GUI/Tauri visual smoke or browser E2E workflow was recorded in this verification run.

## 1. Thông tin Repository & Baseline

- **Workspace:** Monorepo (`npm workspaces`: `apps/*`, `packages/*`). Không phải git repo (chưa khởi tạo `.git`).
- **Checks đang chạy xác minh:** `typecheck`, `lint`, `test:ts`, `test:rust`, `build:web`.

## 2. Trạng thái các Module

| Module                 | Vị trí                                                                                                       | Trạng thái              | Ghi chú thực tế                                                                                                                                                               |
| ---------------------- | ------------------------------------------------------------------------------------------------------------ | ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Shared Types & Core    | `packages/shared-types`, `packages/core`, `packages/config`                                                  | **DONE**                | Contract đầy đủ, đã thêm `test-generator.ts` (Random/Boundary/Special) + unit tests, sửa lỗi encoding verdict                                                                 |
| Curriculum             | `packages/curriculum`                                                                                        | **PARTIAL**             | 23+ bài học, hỗ trợ `language` (`cpp`/`python`), cần mở rộng thêm nội dung song ngữ VI/EN                                                                                     |
| Knowledge Hub          | `packages/knowledge`                                                                                         | **PARTIAL**             | 9784 entries từ snapshots (CSES, VNOI, Chuyentin, VisuAlgo...), có integrity tests                                                                                            |
| STL Docs               | `packages/stl-docs`                                                                                          | **PARTIAL**             | Có compile tests thật với C++17 toolchain                                                                                                                                     |
| Problems & Judge       | `packages/problems`, `apps/server`, `packages/native-core`                                                   | **PARTIAL**             | Hỗ trợ C++17 + Python qua `/api/execute` & Tauri native-core; cần bổ sung test generator, sandbox hardening cho Online Judge                                                  |
| Visualization          | `packages/visualization-engine`                                                                              | **PARTIAL**             | Có 22 tests (kèm compile check C++17 snippets)                                                                                                                                |
| Database & Sync        | `packages/database`, `packages/sync-engine`, `packages/postgres-sync`                                        | **DONE**                | SQLite migrations, outbox sync, Firebase + PGlite tests pass                                                                                                                  |
| Frontend UI (Zeta)     | `apps/desktop/src`                                                                                           | **DONE**                | Đã tích hợp mode song ngữ `VI/EN` cho Topbar, `Home`, `Wiki`, `Exercises`, `IDE`, `Visualizer`, `Graph`, `Mapset`, `STL`, `Lesson`, `Settings` (kèm 4 tab con) và `AdminView` |
| Firebase 3-Project     | `infrastructure/firebase`, `apps/desktop/src/adapters/firebase.ts`                                           | **DONE**                | Cấu hình 3 project (`cmsn-12345`, `recording-1f600`, `z10t1-1234`) qua env-only trong `.env.example` & `FIREBASE_PROJECTS`                                                    |
| Admin Dashboard & RBAC | `apps/desktop/src/views/AdminView.tsx`, `apps/server/src/index.ts`                                           | **DONE**                | Giao diện Admin + server-side `authorizeAdmin` (`ADMIN_UIDS`), `GET /api/admin/overview`, `POST /api/admin/audit` có integration test                                         |
| Zeta Wiki (C++/Python) | `packages/knowledge/src/wiki*.ts`, `apps/desktop/src/views/WikiWorkspaceView.tsx`, `apps/desktop/src/wiki/*` | **DONE (local/domain)** | 90 bài (83 chương blueprint + 7 seed), renderer/workspace, autosave local qua `wiki.store.v1`, publish validation; chưa có cloud persistence riêng cho wiki                   |

## 2.1 Zeta Wiki — xác minh 2026-12-15

- Catalog: 28 chuyên mục (15 C++, 13 Python), 83 chương blueprint, tổng 90 bài wiki; `chapterOrder`/`chapterVi` không trùng trong cùng chuyên mục.
- Liên kết kiến thức: chỉ dùng prerequisite/related bài viết, lesson ID đã tồn tại trong curriculum và problem ID metadata (`cses:*`); `EXTERNAL_PROBLEMS` không lưu đề bài/editorial. Kiểm tra snapshot CSES: `used=31`, `missing=0`.
- Workspace: category tree sort theo chương, breadcrumb/chapter head, TOC động từ Markdown, traces + visualizations trong read/preview, tìm kiếm/tag, bookmark/recent, autosave bản nháp, preview, publish có chặn lỗi chất lượng, revision history.
- Renderer: syntax highlighting C++/Python, LaTeX dạng text, bảng/ảnh/sơ đồ, liên kết nội bộ `[[id|label]]`; không dùng KaTeX/remark/marked dependencies mới.
- Flow kiểm thử domain: Create → Draft → Preview → Publish → Search → Open → Bookmark → Related problem trong `apps/desktop/src/wiki/store.test.ts`; chưa phải browser E2E.
- Lệnh đã chạy: `npm run typecheck` PASS; `npm run lint` PASS; `npm run test:ts` PASS (24 files, 149 tests); `npm run build:web` PASS (có Vite warning cũ về dynamic/static import của `firebase.ts`); focused `npx vitest run packages/knowledge/src/wiki.test.ts apps/desktop/src/wiki/store.test.ts apps/desktop/src/wiki/markdown.test.ts` PASS (3 files, 13 tests).
- Chưa chạy lại: `npm run test:rust`, `npm run build:desktop`, `npm run test:emulators`, smoke GUI/Tauri. `npm run format:check` FAIL với 87 file formatting drift có sẵn; không chạy `format --write` để tránh sửa ngoài phạm vi.

## C?p nh?t x?c minh (2026-12-11, phi?n n?y)

- ?? b? sung knowledge Python 3.15+ v? C++ (metadata/provenance + m? t? ti?ng Vi?t g?c + link g?c; kh?ng mirror n?i dung):
  - `packages/knowledge/src/catalog.ts`: th?m ngu?n `cppreference`, `cpp-stdlib`; l?m r? policy `python-docs`.
  - `packages/knowledge/src/index.ts`: m? r?ng `PYTHON_ROADMAP` (th?m ch? ?? + whatsnew 3.13/3.14/3.15) v? th?m `CPP_REFERENCE_TOPICS` (C++17/C++20/STL) v?o index t?m ki?m.
  - `apps/desktop/src/views/KnowledgeView.tsx`: tab Python hi?n th? l? tr?nh b?i h?c + tham chi?u docs ch?nh th?c; tab algorithms hi?n th? m?c tham chi?u C++17/C++20/STL; s?a mojibake trong view.
  - `packages/stl-docs/src/index.ts`: s?a mojibake chu?i ti?ng Vi?t (kh?ng ??i logic).
- Ngu?n ?? fetch th?c t? (webfetch): docs.python.org whatsnew 3.13/3.14/3.15, en.cppreference.com/w/cpp/17. Ch?a fetch "master URL source lists" (kh?ng c? danh s?ch URL trong ng? c?nh) => kh?ng claim.
- Verify ?? ch?y: `npm run typecheck` PASS; `npm run lint` PASS.
- Ch?a ch?y/verify: `npm run build:web`, full `npm run test:ts`, `npm run test:rust`, `npm run build:desktop`, smoke GUI/Tauri runtime, judge runtime evidence.

## 3. Lỗi / Khoảng trống ưu tiên (Critical Gaps)

1. **Chế độ song ngữ Việt / Anh (VI/EN Mode):** Đã có `i18n.ts`, nút chuyển `VI / EN` trên Topbar và hỗ trợ ở `HomeView`, `SettingsHubView`, `ExercisesView`, `IDEView`. Cần mở rộng nốt cho `WikiView`, `VisualizerView`, `GraphView`, `MapsetView`, `StlView`, `LessonView`.
2. **Firebase 3-Project Separation:** Chưa tách cấu hình 3 project (`cmsn-12345`, `recording-1f600`, `z10t1-1234`) trong `packages/firebase` hoặc adapter.
3. **Admin & Analytics:** Chưa có Admin Dashboard có kiểm tra quyền server-side.
4. **Online Judge Sandbox:** Worker hiện chạy subprocess; cần tài liệu hóa và tách lớp sandbox rõ ràng cho môi trường production.
