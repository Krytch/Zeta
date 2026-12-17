# Phát triển

## Yêu cầu

| Tool         | Đã kiểm chứng                   | Ghi chú                                           |
| ------------ | ------------------------------- | ------------------------------------------------- |
| Node.js      | v24.19.0                        | engine ≥ 22                                       |
| npm          | 11.17.0                         | engine ≥ 10                                       |
| Rust         | 1.97.1 `x86_64-pc-windows-msvc` | cần Visual Studio C++ Build Tools                 |
| Python       | 3.15.0                          | chỉ để sinh icon                                  |
| g++          | MinGW-W64 8.1.0                 | đủ cho C++17; ASan/UBSan cần MSYS2 UCRT64 mới hơn |
| Docker       | không có                        | cấu hình Docker chưa kiểm chứng                   |
| WiX binaries | Tauri tự tải (wix314)           | MSI đã build thật qua `candle`/`light`            |
| Java         | JRE 21                          | Firestore/Functions emulator cần Java 11+         |

Nếu `cl.exe` không nằm trên PATH, dùng `infrastructure/scripts/build-windows.ps1` (tự tìm `vcvars64.bat` qua vswhere) hoặc:

```powershell
cmd /c "call `"C:\Program Files\Microsoft Visual Studio\18\Community\VC\Auxiliary\Build\vcvars64.bat`" >nul && cargo test -p native-core"
```

## Cài đặt

```powershell
npm ci --no-audit --no-fund
# Nếu esbuild bị chặn postinstall:
npm approve-scripts esbuild --allow-scripts-pin
```

`package.json` có `allowScripts` pin cho esbuild; vẫn nên approve sau khi reinstall nếu npm cảnh báo.

## Lệnh thường dùng

```powershell
npm run typecheck          # strict TS, exactOptionalPropertyTypes
npm run test:ts            # 94 tests / 14 files, gồm judge g++ thật, knowledge catalog và visualizer trace
npm run lint
npm run format:check
npm run build:functions    # Cloud Function syncOutbox
npm run test:emulators     # 5 rules + 5 Function tests (cần Java 21+)
cargo test -p native-core  # 14 tests, có g++ thật
cargo check -p cp-learning-studio
npm run build:web          # Vite, Monaco bundle locally
npm run dev:web -w @platform/desktop
npm run dev:server         # judge + AI gateway + self-hosted sync trên 8787
npm run dev                # Tauri dev
```

Biến môi trường xem `.env.example` và `docs/firebase.md`. Không commit `.env.local`. Để bật self-hosted sync, đặt `DATABASE_URL` (server-side) và `VITE_SYNC_BASE_URL` (client); chạy `npm run db:migrate -w @platform/server` trước khi push. Không commit connection string.

Nếu Java mặc định thấp hơn 21 (ví dụ 1.8 hoặc 17), đặt `JAVA_HOME`/`PATH` tới JDK 21+ trước khi chạy `npm run test:emulators`. Firestore emulator dùng port 8081, Functions port 5002 để tránh xung đột port thường gặp.

## Build Windows

```powershell
# NSIS + portable ZIP
powershell -NoProfile -ExecutionPolicy Bypass -File infrastructure/scripts/build-windows.ps1 -NoMsi -Portable

# Đầy đủ NSIS + MSI + portable (Tauri tự tải WiX binaries)
powershell -NoProfile -ExecutionPolicy Bypass -File infrastructure/scripts/build-windows.ps1 -Portable
```

Script tự kiểm tra prereq, sinh icon, chạy typecheck/test/lint/format check, build Cloud Function, build frontend rồi `npx tauri build` từ `apps/desktop`. Dùng `-SkipTests` hoặc `-SkipInstall` chỉ khi đã kiểm chứng riêng; output vẫn phải được review.

Artifact build lại sau thay đổi cuối:

- `target\release\cp-learning-studio.exe` — binary chạy trực tiếp
- `artifacts\cp-learning-studio.exe` — bản copy standalone
- `target\release\bundle\nsis\CP Learning Studio_0.1.0_x64-setup.exe` — 4.40 MiB
- `target\release\bundle\msi\CP Learning Studio_0.1.0_x64_en-US.msi` — 6.07 MiB
- `artifacts\cp-learning-studio-portable.zip` — 5.47 MiB
- `artifacts\cp-learning-studio-web.zip` — 1.55 MiB
- `artifacts\SHA256SUMS.txt` — checksum cho các artifact trên

Installer chưa được cài thử trên máy sạch, chưa signing/updater.

## Debug toolchain locally

1. Mở app → **Toolchain** → xem bảng detected tools.
2. Nếu thiếu g++, cài MSYS2 UCRT64: `pacman -Syu`, rồi `pacman -S mingw-w64-ucrt-x86_64-gcc gdb`.
3. Dán đường dẫn `g++.exe` vào ô Compiler path → Lưu cấu hình.
4. Vào IDE, chọn profile, bấm "Biên dịch & chạy". Kết quả là exit code/stdout/stderr thật; nút Hủy gọi cancel thật. Trên web, nếu không có `VITE_API_BASE_URL` thì IDE báo "không hỗ trợ biên dịch từ browser" thay vì giả lập.

## Quy tắc khi sửa code

- Thêm field vào contract TS thì cập nhật `models.rs` tương ứng (serde camelCase) và test hai bên.
- Không import `@platform/database` từ frontend (package dùng `node:fs`); dùng helper trong `@platform/core`.
- Chỉ `apps/desktop/src/adapters/firebase.ts` đọc env `VITE_FIREBASE_*`/`VITE_SYNC_BASE_URL` rồi chuyển cho `sync-engine`; tuyệt đối không log service account hay provider key.
- Không trả "compile success" nếu compiler exit code khác 0 hoặc output file không tồn tại.
- Mỗi thay đổi DB phải kèm migration mới và test idempotent.
- Mọi write mới phải đi kèm outbox operation và conflict policy; không silent drop.
- Thêm lesson phải giữ 19 steps, code C++17 biên dịch được và reference nằm trong whitelist.
