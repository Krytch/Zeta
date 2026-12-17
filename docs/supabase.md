# Chuyển cloud backend sang Supabase

Supabase được dùng làm PostgreSQL managed cho outbox và Wiki. Giai đoạn chuyển tiếp
giữ Firebase Auth để không làm mất luồng đăng nhập hiện tại; server tiếp tục xác minh
Firebase ID token và dùng cùng UID để sở hữu dữ liệu trong Supabase.

## Cấu hình riêng tư

Không commit `.env.local` và không đưa database password, `SUPABASE_SECRET_KEY` hoặc
service credential vào client, mã nguồn, log hay tài liệu. Dùng tên biến sau trong
`.env.local` của server:

- `DATABASE_URL`: connection string transaction pooler của Supabase cho server runtime.
- `DIRECT_URL`: connection string session pooler/direct của Supabase cho migration.
- `DATABASE_SSL=true`: bật TLS cho kết nối PostgreSQL.
- `VITE_API_BASE_URL`: URL của API server; ứng dụng dùng endpoint `/api/wikiArticles`.
- `VITE_SYNC_BASE_URL`: URL của API server; client gửi outbox qua `/api/syncOutbox`
  và đọc state qua `/api/syncState`.
- `FIREBASE_PROJECT_ID` và `ADMIN_UIDS`: giữ trong giai đoạn Firebase Auth còn hoạt động.

Thêm `sslmode=require` vào connection strings nếu dashboard Supabase chưa thêm tham số
TLS. Không dùng connection string có placeholder `[YOUR-PASSWORD]` cho kết nối thật.
`DATABASE_URL` và `DIRECT_URL` là server-only, không có tiền tố `VITE_`.

## Khởi tạo

1. Tạo `.env.local` từ `.env.example`, điền connection strings từ Supabase Dashboard
   và không lưu password trong repo.
2. Chạy `npm run db:migrate -w @platform/server`. Lệnh ưu tiên `DIRECT_URL` để tạo
   bảng sync/Wiki và policy đọc công khai chỉ cho bài Wiki đã publish.
3. Chạy API server với `DATABASE_URL` và cấu hình `VITE_API_BASE_URL` cùng
   `VITE_SYNC_BASE_URL` trỏ đến API server.
4. Đăng nhập bằng Firebase như trước. Admin đã được server cho phép có thể dùng
   **Đồng bộ Wiki lên Supabase** để nạp các bài published từ catalog/local store.

Client không ghi trực tiếp vào Supabase/PostgREST. Wiki được ghi qua API admin đã
xác thực; dữ liệu người dùng tiếp tục qua outbox và idempotency ledger. RLS chặn
đọc bảng sync từ client; chỉ bài Wiki published được phép đọc công khai.

## Chuyển dữ liệu người dùng hiện có

- Sau khi migrate database và cấu hình `VITE_SYNC_BASE_URL`, đăng nhập từng tài khoản
  Firebase trong ứng dụng, mở **Đồng bộ**, rồi chọn **Chuyển dữ liệu Firebase sang
  Supabase** và xác nhận. Công cụ chỉ đọc dữ liệu thuộc UID đang đăng nhập từ
  `settings`, `notes`, `projects`, `progress`, `bookmarks` và `submissions`, sau đó
  gửi theo lô tối đa 500 operation qua API sync/outbox đã xác thực.
- Dữ liệu Firebase gốc không bị xóa. Khóa idempotency ổn định cho phép chạy lại nếu
  lần chuyển bị gián đoạn; các bản ghi bị từ chối sẽ được báo trong giao diện để xử lý.
  Thực hiện lại cho từng UID cần chuyển. Không đổi cấu hình API sang production cho tới
  khi đã kiểm tra kết quả.

## Những gì chưa tự động chuyển

- Không có thao tác nào được thực hiện trên project Supabase từ phiên này. Cần cấu hình
  connection strings trong env cục bộ, chạy migration, đồng bộ Wiki và chủ động chạy
  quy trình chuyển dữ liệu theo từng tài khoản.
- Firebase Auth vẫn là nguồn danh tính. Chuyển sang Supabase Auth cần một đợt riêng;
  không thể chuyển password người dùng qua publishable key.
- Chỉ những collection người dùng được liệt kê ở trên được nhập bởi công cụ trong ứng
  dụng. Dữ liệu khác, nếu có, cần được kiểm kê và chuyển bằng quy trình riêng.
- Không cần `@supabase/ssr` hay component shadcn dành cho Next.js trong ứng dụng React/Vite
  hiện tại. Kết nối server dùng PostgreSQL driver đã có; không cài thêm Prisma hoặc
  Supabase SDK nếu chưa có luồng nào cần chúng.
