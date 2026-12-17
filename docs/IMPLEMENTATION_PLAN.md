# IMPLEMENTATION_PLAN.md — CP Learning Studio

Lộ trình triển khai tiếp nối mã nguồn hiện có (không viết lại từ đầu, không phá vỡ các test đang pass).

## Zeta brand identity continuation (2026-12-16)

- DONE (implemented): chọn Concept A Zeta code-path làm identity duy nhất; thêm `BrandMark`, AppIcon bookmark integration, primary logo SVG và tài liệu brand/icon/design system.
- VERIFIED: typecheck, full TS tests, Rust tests, web build và Tauri desktop build; validated SVG/PNG dimensions.
- BLOCKED: GUI visual smoke/E2E chưa được thực hiện.

## Phase 0 — Audit (DONE)

- Kiểm tra cấu trúc monorepo (`apps/desktop`, `apps/server`, `packages/*`, `infrastructure/*`).
- Chạy baseline `typecheck`, `lint`, `test:ts`, `test:rust`.
- Tạo `docs/PROJECT_STATUS.md` và `docs/IMPLEMENTATION_PLAN.md`.

## Phase 1 — Foundation & Bilingual VI/EN Mode (IN PROGRESS)

- Tạo module i18n (`apps/desktop/src/i18n.ts`) hỗ trợ **Tiếng Việt (`vi`)** và **English (`en`)** với kiểu dữ liệu strict TypeScript.
- Thêm nút chuyển đổi `VI / EN` trên Topbar (`apps/desktop/src/App.tsx`), lưu trạng thái vào `localStorage` (`cpls.uiLang`).
- Áp dụng song ngữ cho Navigation, Topbar, Error banner, HomeView, SettingsHubView và các nhãn dùng chung, từng bước mở rộng sang toàn bộ views.
- Viết unit test kiểm tra đầy đủ key i18n giữa `vi` và `en` (không thiếu key).

## Phase 2 — Firebase 3-Project Architecture

- Bổ sung cấu hình & `.env.example` cho 3 project: `cmsn-12345` (Main/Auth), `recording-1f600` (Content), `z10t1-1234` (Auxiliary/Analytics).
- Đảm bảo không lộ secrets, giữ nguyên cơ chế `syncOutbox`.

## Phase 3 — IDE, Toolchain & Judge Enhancements

- Nâng cấp multi-test runner, hiển thị % điểm, phân biệt rõ `AC / WA / CE / TLE / MLE / RE`.
- Tích hợp Test Generator (Manual, Random, Boundary, Stress) gắn với constraints của bài tập.

## C?p nh?t th?c hi?n (2026-12-11, slice knowledge)

- DONE (verified): b? sung knowledge Python 3.15+ (roadmap + whatsnew 3.13/3.14/3.15, link docs.python.org) v? C++17/C++20/STL reference topics (cppreference/libstdc++) d??i d?ng metadata/provenance + m? t? ti?ng Vi?t g?c; wiring v?o `KnowledgeView`; `npm run typecheck` + `npm run lint` PASS.
- TODO (ch?a l?m): m? r?ng curriculum/b?i h?c n?i b? Python & C++ (n?i dung g?c), test-generator/judge runtime evidence, UI redesign to?n b?, icon registry/AppIcon (Lucide) migration, fetch/??i chi?u master URL source lists (khi c? danh s?ch URL).

## Phase 4 — Wiki, Curriculum, Visualization & Knowledge Graph

- Bổ sung nội dung bài học theo chuẩn 19 mục, hỗ trợ KaTeX và thuật toán mô phỏng tương tác.
- Hoàn thiện Knowledge Graph (zoom, pan, search, filter, learning path).
- DONE (verified 2026-12-15): Zeta Wiki C++/Python với 83 chương blueprint + 7 seed = 90 bài; workspace có category tree, search/tag, breadcrumb/TOC, trace/visualization, autosave draft, preview, publish validation, revision history, bookmark/recent và liên kết metadata tới lesson/problem. Renderer dùng syntax highlighting tự viết, LaTeX dạng text, bảng/ảnh/sơ đồ và link nội bộ; chưa bundle KaTeX/remark. Verify: `npm run typecheck` PASS, `npm run lint` PASS, `npm run test:ts` PASS (24 files/149 tests), `npm run build:web` PASS, focused wiki tests PASS (3 files/13 tests).

## Phase 5 — Admin Dashboard & Final Verification

- Triển khai Admin Dashboard với server-side authorization & audit logs.
- Chạy toàn bộ test suite (`typecheck`, `lint`, `test:ts`, `test:rust`, `build:web`).
