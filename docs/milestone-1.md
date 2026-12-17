# Milestone 1 — Foundation + offline desktop slice

> Tài liệu lịch sử: các con số và trạng thái dưới đây mô tả thời điểm kết thúc milestone 1. Một số hạng mục từng "Chưa" đã được làm ở milestone 2; xem `docs/milestone-2.md` cho trạng thái hiện tại. Installers cũng đã được build lại, nên số liệu artifact ở đây đã cũ.

## Phạm vi đã giao (tại milestone 1)

| Hạng mục                                                          | Trạng thái lúc đó | Bằng chứng locally                                        |
| ----------------------------------------------------------------- | ----------------- | --------------------------------------------------------- |
| Monorepo npm workspaces + strict TS                               | Xong              | `npm run typecheck` sạch                                  |
| Shared contracts/config/core                                      | Xong              | 15 Vitest tests pass                                      |
| SQLite migrations, WAL, FK, FTS5, backup                          | Xong              | TS + Rust tests pass                                      |
| Outbox bền vững + conflict policies                               | Xong (local part) | Test due/failed/idempotency                               |
| Vietnamese seed 3 lessons × 19 steps                              | Xong              | 5 curriculum tests, integrity + refs                      |
| Rust toolchain detection + profiles                               | Xong              | g++ thật được detect                                      |
| Compile/run C++17 thật                                            | Xong              | 5 integration tests với g++ 8.1.0                         |
| Timeout / cancel / output limit / cache                           | Xong              | Tests assert `timedOut`, `cancelled`, `cacheHit`          |
| Windows Job Object                                                | Xong              | `unsafe impl Send` cho handle; kill-on-close + memory cap |
| Tauri 2 desktop adapter                                           | Xong              | `cargo check -p cp-learning-studio` sạch                  |
| React + Monaco offline bundle                                     | Xong              | Vite build 1106 modules, worker đóng gói locally          |
| Desktop UI (dashboard/curriculum/lesson/IDE/notes/toolchain/sync) | Xong              | Build + typecheck                                         |
| NSIS installer + portable ZIP                                     | Xong              | Script build thật, artifact tồn tại                       |
| MSI                                                               | Xong              | Tauri tự tải WiX binaries; `candle`/`light` chạy thật     |
| Firebase live connector                                           | Chưa lúc đó       | Code connector hoàn thành ở milestone 2; live vẫn chưa    |
| Remote judge / sandbox                                            | Chưa lúc đó       | Server educational subprocess ở milestone 2; sandbox chưa |
| PWA service worker / AI tutor / assessments                       | Chưa lúc đó       | Đã làm ở milestone 2; graph canvas vẫn chưa               |
| Docker image / compose                                            | Chưa kiểm chứng   | Docker không cài trên máy này                             |

## Kết quả kiểm chứng lúc đó

```text
npm run typecheck        -> exit 0
npm run test:ts          -> 4 files, 15 tests passed
cargo test -p native-core -> 8 unit + 5 integration tests passed
cargo check -p cp-learning-studio -> exit 0
npm run lint             -> exit 0
npm run format:check     -> All matched files use Prettier code style
npm run build:web        -> apps/desktop/dist, Monaco worker bundled locally
build-windows.ps1 -Portable -SkipInstall
  -> target\release\bundle\nsis\CP Learning Studio_0.1.0_x64-setup.exe (4.11 MiB)
  -> target\release\bundle\msi\CP Learning Studio_0.1.0_x64_en-US.msi (5.77 MiB)
  -> artifacts\cp-learning-studio-portable.zip (5.17 MiB)
```

Môi trường: Windows, Node 24.19.0, npm 11.17.0, rustc/cargo 1.97.1 MSVC, g++ MinGW-W64 8.1.0, VS 18 Community với `vcvars64.bat`.

## Giới hạn đã biết lúc đó

1. Local execution **không phải sandbox**: chương trình chạy với quyền user, Job Object chỉ là best-effort memory cap + kill tree.
2. Browser preview chỉ đọc giáo trình; mọi locally feature throw lỗi tiếng Việt rõ ràng, không giả lập compile/persistence.
3. Sanitizer profile có thể fail trên MinGW-w64 8.1.0; kết quả biên dịch thật được hiển thị, không che giấu.
4. Docker/signing/updater chưa kiểm chứng; CI workflow chưa chạy trên GitHub. Installer tạo ra nhưng chưa chạy cài đặt trên máy sạch.
5. Firebase chưa nối ở milestone 1; outbox chỉ tích luỹ locally. Không có secret trong repo.
6. Giáo trình mới 3 bài (vertical slice); hiện đã mở rộng lên 23 bài ở milestone 2.
7. Icon là placeholder sinh bằng script, chưa có artwork chính thức.
8. `settings` dùng JSON value + field versions; chưa có UI phân quyền/đa account.

## Các mục đã làm tiếp ở milestone 2

1. Firebase Auth + Cloud Function `syncOutbox` + outbox drain UI + conflict display; rules emulator/live vẫn chưa kiểm chứng.
2. Server judge qua `/api/execute` + adapter `ExecutionEnvironment = "remote"`, vẫn giữ local educational mode.
3. PWA/service worker + web adapter có localStorage bền vững và API thật.
4. Curriculum 23 bài, assessments và AI tutor gateway multi-provider (key server-side).
5. Windows artifacts đã build lại; signing/updater/CI GitHub/installer trên máy sạch/Docker vẫn chưa kiểm chứng.
