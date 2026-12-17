# FIREBASE_SETUP.md — Kiến trúc 3 Firebase Project

CP Learning Studio tách dữ liệu cloud theo 3 project độc lập:

| Project | ID mặc định | Trách nhiệm |
|---|---|---|
| **CMSN (Main)** | `cmsn-12345` | Firebase Auth, user profile, preferences, progress, achievements, bookmarks |
| **Recording (Content)** | `recording-1f600` | Wiki, curriculum, lessons, problems, tags, editorials, test metadata |
| **Z10T1 (Auxiliary)** | `z10t1-1234` | Analytics aggregation, archives, background job metadata, auxiliary logs |

## Quy tắc bảo mật bắt buộc
1. **Không đưa** Service Account JSON, Private Key, hay Firebase Admin credentials vào `VITE_*` hoặc client bundle.
2. Mọi thao tác ghi từ client lên cloud phải đi qua `syncOutbox` (idempotent) trong `packages/sync-engine` và `apps/desktop/src/adapters/firebase.ts`. Không gọi Firestore write trực tiếp từ UI component.
3. Cấu hình biến môi trường theo `.env.example` (gốc repo) và `apps/desktop/.env.example`.

## Kiểm thử
- Rules & Functions emulator: `npm run test:emulators` (yêu cầu Firebase CLI & Java runtime).
- Unit tests Firebase adapter: `npm run test:ts` (`packages/sync-engine/src/firebase.test.ts`).
