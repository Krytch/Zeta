# Deployment & self-hosted

Docker **không có** trên máy xây dựng này, nên image/compose chỉ là cấu hình reproducible, chưa được build hay chạy. Các phần build_local thì có bằng chứng riêng bên dưới.

## Web tĩnh / PWA

Frontend build ra `apps/desktop/dist` bằng Vite; Monaco được bundle locally (không CDN).

```powershell
npm run build:web
npx vite preview --outDir apps/desktop/dist
```

`apps/desktop/public/` chứa `manifest.webmanifest`, `sw.js` và `icon-128.png`; SW chỉ cache shell, không intercept `/api/` hay Firebase traffic. Web dùng localStorage bền vững cho outbox/progress/notes/projects/submissions và báo lỗi rõ ràng khi gặp tính năng chỉ có trên desktop (SQLite, compile locally). Remote judge chỉ bật khi đặt `VITE_API_BASE_URL`.

`infrastructure/docker/Dockerfile.web` + `nginx.conf` đóng gói phần tĩnh; **chưa kiểm chứng Docker**.

## Server tự host

`apps/server` chạy mặc định tại `127.0.0.1:8787` (`SERVER_PORT`), CORS theo `SERVER_ALLOWED_ORIGINS`.

| Endpoint          | Chức năng                                                              |
| ----------------- | ---------------------------------------------------------------------- |
| `/api/health`     | Trạng thái judge/auth/AI và số lesson                                  |
| `/api/execute`    | g++/clang++ thật; validate path, body, timeout ≤ 60s, output ≤ 1 MiB   |
| `/api/tutor`      | OpenAI-compatible/Gemini, key chỉ đọc từ env server                    |
| `/api/syncOutbox` | push outbox self-hosted; verify ID token, UID mismatch, 500 op/request |
| `/api/syncState`  | pull preview theo uid/`since`, cùng cơ chế xác thực                    |

Khi có `FIREBASE_PROJECT_ID`, mọi endpoint trừ `/api/health` yêu cầu Firebase ID token hợp lệ. Không cần service account file; verifier dùng chứng chỉ public của Google. Judge là **educational subprocess**, không phải sandbox multi-tenant; hardening bằng container/seccomp/non-root/network-off vẫn là việc tương lai.

Client chuyển sang server self-hosted bằng `VITE_SYNC_BASE_URL` (ví dụ `http://127.0.0.1:8787`); khi đó outbox push/pull đi qua HTTP provider thay vì Cloud Function Firebase. Không được đặt server API key hay service-role credential vào `VITE_*`.

Chạy locally: `npm run dev:server` hoặc `npm run start:server`. `infrastructure/docker/Dockerfile.server` + compose là cấu hình mẫu, chưa build.

## Firebase

- `firebase.json`, `firestore.rules`, `storage.rules`, `firestore.indexes.json` nằm trong `infrastructure/firebase/`; Cloud Function ở `infrastructure/firebase/functions/`.
- Build function: `npm run build:functions`. Deploy thật cần Firebase CLI + project có quyền; ở đây **chưa deploy**.
- Rules và Function đã chạy emulator: `npm run test:emulators` (cần JRE 21+) → 5 rules tests + 5 syncOutbox tests passed. Firestore emulator dùng port 8081, Functions port 5002.
- Điền `VITE_FIREBASE_*` và `VITE_FIREBASE_FUNCTIONS_BASE_URL` trong `.env.local` locally. Không commit config thật dù là public identifier.
- Không đưa service-role credential vào client bundle, Tauri bundle hay `VITE_*`.

## Postgres tùy chọn

`@platform/postgres-sync` implement Drizzle schema, policy engine dùng chung với Cloud Function, transaction/idempotency ledger và script migrate. Server tự host bật sync khi có `DATABASE_URL`.

```powershell
# Chạy migration (yêu cầu Postgres thật)
$env:DATABASE_URL = "postgresql://user:pass@host:5432/cp_learning"
npm run db:migrate -w @platform/server
```

Compose có service `postgres` (kèm healthcheck) và service `sync-migrate` one-shot; `DATABASE_URL` phải được đặt trong `.env` gitignored (không commit). Adapter đã test với fake pool + assertion SQL (6 tests) và 5 test trên PGlite (PostgreSQL engine thật dạng WASM) nhưng **chưa chạy server Postgres thật qua mạng/TLS** trong môi trường này - không xem là production-ready.

## Desktop

`infrastructure/scripts/build-windows.ps1` tạo NSIS, MSI và portable. Script tự kiểm tra prereq, sinh icon, chạy typecheck/test/lint/format check, build Cloud Function, build frontend và bundle.

Artifact build lại sau thay đổi cuối:

- `target\release\cp-learning-studio.exe` — binary chạy trực tiếp
- `artifacts\cp-learning-studio.exe` — bản copy standalone
- `target\release\bundle\nsis\CP Learning Studio_0.1.0_x64-setup.exe` — 4.40 MiB
- `target\release\bundle\msi\CP Learning Studio_0.1.0_x64_en-US.msi` — 6.07 MiB
- `artifacts\cp-learning-studio-portable.zip` — 5.47 MiB
- `artifacts\cp-learning-studio-web.zip` — 1.55 MiB (nội dung `apps/desktop/dist`, host tĩnh tùy ý)
- `artifacts\SHA256SUMS.txt` — checksum cho các artifact trên

Tauri tự tải WiX binaries cho MSI. Portable mode dùng file marker `portable-mode`; DB nằm trong `.\data`. Signing/updater để trống trong `.env.example`, chưa cấu hình.

## Checklist trước khi public release

1. Chạy thử NSIS và MSI trên máy sạch (chưa làm).
2. Thay icon placeholder bằng artwork chính thức (`infrastructure/scripts/generate-icons.py` chỉ tạo icon kỹ thuật).
3. Cấu hình signing + updater + privacy policy + WebView2 bootstrapper policy.
4. Chạy full CI matrix (workflow có sẵn nhưng chưa chạy trên GitHub ở đây).
5. Deploy rules/indexes/function đã qua emulator, sau đó smoke-test Firebase live.
6. Build Docker image/compose, chạy Postgres migration thật và hardening judge bằng container non-root, read-only FS, network disabled, quota.
7. Cấu hình AI provider thật bằng key server-side, không đưa vào `VITE_*`.
