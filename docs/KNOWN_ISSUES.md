# KNOWN_ISSUES.md — CP Learning Studio

1. **Workspace chưa khởi tạo Git:** Lệnh `git status` báo `not a git repository`. Cần `git init` nếu muốn quản lý lịch sử commit.
2. **Dịch nội dung bài học/wiki chuyên sâu:** Giao diện điều hướng và các màn hình chính đã hỗ trợ song ngữ `VI / EN`; phần thân bài giảng dài trong `curriculum`/`knowledge` giữ tiếng Việt làm ngôn ngữ chính theo `AGENTS.md`.
3. **Docker & Firebase Emulators:** Cấu hình Docker đã được harden (`cap_drop: ALL`, `no-new-privileges`, `pids_limit`, `mem_limit`), nhưng chưa chạy `docker compose` hoặc `npm run test:emulators` tại máy local do môi trường không chạy Docker/Emulator daemon.
