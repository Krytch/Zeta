# SQLite schema & migration

File: `packages/database/migrations/0001_init.sql`, `0002_fts.sql`. Rust nhúng cả hai bằng `include_str!`, TS test đọc bằng `node:fs`. **Không copy SQL sang bên thứ ba.**

## Nguyên tắc đã áp dụng

- `PRAGMA journal_mode=WAL`, `foreign_keys=ON`, `busy_timeout=5000`.
- Migration tracking bằng bảng `schema_meta(key,value)`; mỗi migration chạy trong một transaction và ghi key `migration:<file>`. Chạy lại không tạo trùng.
- Text search dùng FTS5 với cột đã chuẩn hoá (bỏ dấu tiếng Việt, đưa `đ` về `d`, lower-case) để `ftsQuery("da cu so")` khớp "Đạ cú số".
- Mọi entity sync được có `version`, `updated_at`, `sync_status`.
- `outbox.idempotency_key` là UNIQUE: retry không tạo bản trùng.
- `settings_field_versions` lưu version riêng từng field cho policy `field-level-lww`.
- `edit_history` lưu snapshot trước khi update note/project.
- Backup bằng `VACUUM INTO '<path>'`; restore là thay file DB khi ứng dụng đóng.
- Web/PWA không có SQLite: `PlatformAdapter` dùng localStorage bền vững cho cùng nhóm entity và outbox, với lỗi rõ ràng cho tính năng chỉ có trên desktop.

## Bảng chính

| Bảng                                                     | Mục đích                                   |
| -------------------------------------------------------- | ------------------------------------------ |
| `settings`, `settings_field_versions`                    | Cấu hình locally + field version           |
| `notes`, `notes_fts`, `edit_history`                     | Ghi chú Markdown + FTS + lịch sử sửa       |
| `curriculum_items`, `dependency_edges`, `curriculum_fts` | Cache giáo trình + graph + FTS             |
| `projects`, `test_collections`                           | Project C++17 và bộ test locally           |
| `progress_events`                                        | Sự kiện học tập, merge được                |
| `submissions`                                            | Kết quả chạy locally (environment=`local`) |
| `outbox`                                                 | Hàng đợi đồng bộ bền vững                  |
| `sync_state`                                             | Token/đồng bộ metadata locally             |

Submission trên cloud nằm ở `submissions/{submissionId}` của Firebase và do `syncOutbox` ghi theo policy immutable; client không được rules cho ghi trực tiếp. Xem `docs/firebase.md`.

## Vị trí file trên Windows

- Installed: `%APPDATA%\com.codeplatform.learning\learning-platform.db` (Tauri `app_data_dir()`).
- Portable: cạnh executable, trong `.\data\learning-platform.db`, bật bằng file marker `portable-mode`.

## Tests đã chạy

- TS (`packages/database/src/index.test.ts`): idempotent migrations, FK + unique idempotency, FTS5 tiếng Việt, normalize.
- Rust (`packages/native-core/src/database.rs`): idempotent, FTS, settings version, outbox due/failure/backoff, `VACUUM INTO` tạo file đọc được.
- Rust integration: compile/run C++17 thật, timeout/cancel/cache, không dùng DB giả.

## Chưa làm

- Không có restore UI tự động; không có encryption-at-rest.
- Chưa có schema evolution phức tạp (rename/drop column); migration hiện tại là additive.
- Chưa có migration tự động SQLite/localStorage → Firestore; pull hiện là preview read-only đã chuẩn hoá document.
- PostgreSQL schema cho self-hosted chưa có (chỉ thiết kế ở mức interface).
