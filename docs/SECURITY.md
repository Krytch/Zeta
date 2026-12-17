# SECURITY.md — CP Learning Studio

## Nguyên tắc bảo mật bắt buộc
1. **Không lộ credentials:** Service Account JSON, Private Key, Firebase Admin credentials, API secret keys không bao giờ được đưa vào `VITE_*`, client bundle, logs hoặc docs.
2. **Idempotent Outbox Sync:** Mọi thao tác ghi cloud state từ client đi qua `syncOutbox` (`packages/sync-engine`, `apps/desktop/src/adapters/firebase.ts`). Không gọi Firestore write trực tiếp từ UI component.
3. **Code Execution Isolation:**
   - Local C++ / Python execution (`packages/native-core/src/executor.rs`) là educational subprocess có timeout, cancellation, output cap và cleanup thư mục tạm.
   - Online Judge production phải chạy worker trong container/sandbox tách biệt quyền với backend chính.
4. **RBAC:** Quyền Admin phải được xác thực phía server (Firebase Custom Claims / Cloud Functions / Server middleware), không dựa vào check ở frontend.
