# Firebase path

Firebase là cloud provider mặc định. Auth REST connector, Cloud Function `syncOutbox`, Firestore pull preview và rules/indexes baseline đã được viết; rules và Function **đã chạy emulator thật** (5 + 5 tests), nhưng **chưa chạy live trên project thật**. Không có secret nào được commit.

## Biến môi trường

Chỉ `.env.example` được commit; copy sang `.env.local` (bị gitignore) locally:

```text
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
VITE_FIREBASE_MEASUREMENT_ID=
VITE_FIREBASE_FUNCTIONS_BASE_URL=

# Thay thế Function bằng server tự host khi đặt biến này
VITE_SYNC_BASE_URL=
DATABASE_URL=
DATABASE_SSL=false
VITE_API_BASE_URL=http://127.0.0.1:8787
SERVER_PORT=8787
SERVER_ALLOWED_ORIGINS=http://localhost:5173,http://127.0.0.1:5173,tauri://localhost
FIREBASE_PROJECT_ID=
AI_PROVIDER=
OPENAI_API_KEY=
OPENAI_BASE_URL=https://api.openai.com/v1
OPENAI_MODEL=gpt-4o-mini
GEMINI_API_KEY=
GEMINI_MODEL=gemini-2.0-flash
```

- Các biến `VITE_FIREBASE_*` là public identifier của web config; vẫn để trống trong repo theo lựa chọn dự án.
- `VITE_FIREBASE_FUNCTIONS_BASE_URL` là base URL HTTPS của Cloud Function (ví dụ `https://us-central1-<project>.cloudfunctions.net`). Không có giá trị này (và cũng không có `VITE_SYNC_BASE_URL`) thì outbox push dừng lại locally thay vì ghi trực tiếp Firestore.
- `VITE_SYNC_BASE_URL` là base URL của server tự host. Khi đặt, client dùng HTTP provider tới `/api/syncOutbox` và `/api/syncState`; server cần `DATABASE_URL` chạy migrate. Hai lựa chọn này không dùng đồng thời.
- Không đặt service-role credential vào bất kỳ biến `VITE_*` nào, `tauri.conf` hay bundle. Cloud Function dùng Admin SDK/ADC trong môi trường deploy.
- `FIREBASE_PROJECT_ID` ở server chỉ để verify ID token bằng chứng chỉ public; không cần service account file.

## Luồng ghi

```text
UI -> SQLite/localStorage + outbox (cùng thao tác)
   -> drainCloud() lấy/refresh Firebase ID token
   -> POST {functionsBaseUrl}/syncOutbox { operations }
   -> Function verify token, chặn uid mismatch
   -> transaction: kiểm tra outboxProcessed/{uid}:{key}, áp policy, ghi ledger
   -> { accepted, rejected }
   -> outbox synced / conflict|failed + lastError + backoff
```

Một request tối đa 500 operation. Ledger key được sanitize để làm Firestore document ID. Duplicate delivery luôn trả ack, không ghi đè lần hai. Client marks `synced` chỉ sau ack; operation rejected giữ lại để xử lý tiếp. Không có offline write nào bị bỏ qua im lặng.

## Cấu trúc dữ liệu

```text
users/{uid}/settings/{key}          field-level LWW (fieldVersions map)
users/{uid}/notes/{noteId}          version + updatedAt + deleted
users/{uid}/projects/{projectId}    version + files
users/{uid}/progress/{eventId}      append-only events
users/{uid}/bookmarks/{id}
submissions/{submissionId}          uid, immutable
curriculum/{lessonId}               server-authoritative seed
outboxProcessed/{uid}:{key}         idempotency ledger (Admin SDK only)
```

Wiki được lưu riêng trong Firebase Realtime Database của project Content:

```text
wikiArticles/{articleId}             public read-only Wiki content (Realtime Database)
```

## Đưa Wiki lên Firebase Realtime Database

Đăng nhập Firebase CLI trước khi triển khai rules:

```bash
npm run firebase:login
npm run firebase:wiki:deploy-rules
```

Rules cho phép đọc công khai nhánh `wikiArticles`, chặn ghi từ client và chặn đọc/ghi các
nhánh dữ liệu khác. Cấu hình `VITE_FIREBASE_CONTENT_DATABASE_URL` ở `apps/desktop/.env.local`.
Firebase CLI dùng phiên đăng nhập của bạn để triển khai rules và nạp catalog:

```bash
npm run firebase:wiki:check
npm run firebase:login
npm run firebase:wiki:publish
```

`check` chỉ dựng catalog và báo số lượng/kích thước, không kết nối hay ghi cloud. `publish`
chỉ thêm các bài chưa tồn tại, giữ nguyên bài hiện có; muốn cập nhật các bài trong catalog thì
gọi script trực tiếp với `--apply --force`. Catalog hiện gồm 101 bài Wiki (C++ và Python).
Sau khi deploy rules và nạp dữ liệu, ứng dụng đọc `wikiArticles` từ Realtime Database; nếu
cloud chưa cấu hình hoặc không truy cập được, giao diện báo lỗi và dùng catalog đóng gói làm
dự phòng.

Lệnh deploy rules thay thế rules hiện tại của Realtime Database. Nếu project đã có dữ liệu hoặc
rules khác, hãy xem xét và gộp chúng trước khi triển khai; rules trong repo chỉ mở đọc cho
`wikiArticles` và chặn mọi thao tác khác.

## Rules & indexes

Xem `infrastructure/firebase/firestore.rules`, `storage.rules`, `firestore.indexes.json`, `functions/src/index.ts`. Baseline đã test emulator (`npm run test:emulators`, cần Java 21+): 5 rules tests và 5 Function tests passed. Chưa deploy; vẫn phải review trước khi dùng thật.

- Curriculum: public read, write chỉ bởi quản trị viên/cloud.
- Dữ liệu người dùng: chỉ owner đọc; **mọi write bị chặn ở client rules** để policy được áp tập trung trong Function.
- Ledger: chỉ Admin SDK.
- Submission: do Function ghi và immutable; client không tạo trực tiếp (đã sửa để khớp tài liệu này).

## Conflict policies

| Entity       | Policy                                             |
| ------------ | -------------------------------------------------- |
| settings     | field-level-lww (merge theo field version)         |
| note/project | versioned-conflict → rejected kèm version hiện tại |
| progress     | append/merge event theo idempotency                |
| submission   | immutable (duplicate key = no-op hoặc rejected)    |
| curriculum   | server-authoritative (client write bị từ chối)     |

Retry dùng exponential backoff trong `@platform/sync-engine`; UI Sync hiển thị số operation pushed/rejected, version/policy/payload của conflict, pull preview và nút “So sánh server” để diff field-level (local vs document hiện tại). Với conflict, người dùng có thể `Giữ local` (tăng version có chủ đích), `Bỏ local` (xoá operation) hoặc `Thử lại`; chưa auto-merge.

Backend tự host dùng cùng policies qua `@platform/postgres-sync` với wire contract tương tự. Nếu `DATABASE_URL` không được cấu hình, `/api/syncOutbox` trả 503 kèm hướng dẫn migrate thay vì tăng lặng lẽ.

## Chưa kiểm chứng / chưa làm

- Auth/session, connector và Function đã có unit test + emulator test; **chưa** chạy project thật.
- Deploy rules/indexes/function, Storage upload thực tế chưa làm.
- Session ID token hiện lưu trong localStorage (không phải OS keystore).
- Migration từ local SQLite/localStorage lên Firestore; auto-merge dữ liệu server pull về máy.
