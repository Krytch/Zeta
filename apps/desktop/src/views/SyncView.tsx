import { Fragment, useEffect, useState } from "react";
import {
  diffAgainstServer,
  entityKey,
  findRemoteChange,
  parseConflictVersions,
  remoteDocumentRef,
  type FieldDiff,
} from "@platform/sync-engine";
import type { OutboxOperation } from "@platform/shared-types";
import {
  clearSession,
  drainCloud,
  firebaseStatus,
  migrateFirebaseDataToSupabase,
  pullAll,
  pullPreview,
  signIn,
  signUp,
  type FirebaseUiStatus,
} from "../adapters/firebase";
import { platform, type SyncPayload } from "../adapters/platform";
import { t, type UiLanguage } from "../i18n";

interface Props {
  onError: (message: string) => void;
  uiLang?: UiLanguage;
}

export function SyncView({ onError, uiLang = "vi" }: Props) {
  const [sync, setSync] = useState<SyncPayload | null>(null);
  const [operations, setOperations] = useState<OutboxOperation[]>([]);
  const [account, setAccount] = useState<FirebaseUiStatus>(() => firebaseStatus());
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [remotePreview, setRemotePreview] = useState<unknown[] | null>(null);
  const [diffs, setDiffs] = useState<Record<string, FieldDiff[]>>({});

  async function refresh() {
    try {
      setSync(await platform.syncStatus());
      setOperations(await platform.allOutbox());
      setAccount(firebaseStatus());
    } catch (error) {
      onError(String(error));
    }
  }

  useEffect(() => {
    void refresh();
  }, [onError]);

  async function authenticate(kind: "sign-in" | "sign-up") {
    if (!email || password.length < 6) {
      setMessage("Email và mật khẩu tối thiểu 6 ký tự là bắt buộc.");
      return;
    }
    setBusy(true);
    try {
      const session =
        kind === "sign-in" ? await signIn(email, password) : await signUp(email, password);
      setMessage(`Đăng nhập thành công: ${session.email}`);
      await refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : String(error));
    } finally {
      setBusy(false);
    }
  }

  async function drain() {
    setBusy(true);
    try {
      const result = await drainCloud();
      setMessage(
        `Đã đẩy ${result.pushed} operation, ${result.rejected} bị từ chối. ` +
          `Trạng thái: ${result.snapshot.status}.`,
      );
      await refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : String(error));
    } finally {
      setBusy(false);
    }
  }

  async function preview() {
    setBusy(true);
    try {
      setRemotePreview(await pullPreview());
    } catch (error) {
      setMessage(error instanceof Error ? error.message : String(error));
    } finally {
      setBusy(false);
    }
  }

  async function migrateData() {
    const confirmed = window.confirm(
      "Chuyển dữ liệu của tài khoản Firebase đang đăng nhập sang Supabase? " +
        "Dữ liệu Firebase sẽ được giữ nguyên; các bản ghi xung đột sẽ được báo lại.",
    );
    if (!confirmed) return;
    setBusy(true);
    try {
      const result = await migrateFirebaseDataToSupabase();
      const rejection = result.rejected[0];
      setMessage(
        `Đã chuyển ${result.accepted}/${result.sourceCount} bản ghi sang Supabase.` +
          (result.rejected.length
            ? ` ${result.rejected.length} bản ghi bị từ chối${rejection ? `: ${rejection.error}` : "."}`
            : " Dữ liệu Firebase gốc vẫn được giữ nguyên."),
      );
    } catch (error) {
      setMessage(error instanceof Error ? error.message : String(error));
    } finally {
      setBusy(false);
    }
  }

  async function retry(operation: OutboxOperation) {
    await platform.updateOutbox({
      ...operation,
      status: "pending",
      retryCount: 0,
      nextAttemptAt: null,
      lastError: null,
    });
    await refresh();
  }

  async function keepLocal(operation: OutboxOperation) {
    const { server } = parseConflictVersions(operation.lastError);
    const version = Math.max(operation.version, server ?? 0) + 1;
    await platform.replaceOutbox({
      ...operation,
      version,
      idempotencyKey: entityKey(operation.entityId, version, operation.opType),
      payload: { ...operation.payload, version },
      status: "pending",
      retryCount: 0,
      nextAttemptAt: null,
      lastError: null,
    });
    setMessage(`Giữ phiên bản local: ${operation.entityId} lên v${version}.`);
    await refresh();
  }

  async function discardLocal(operation: OutboxOperation) {
    await platform.removeOutbox(operation.id);
    setMessage(`Đã bỏ thay đổi local cho ${operation.entityId}; dữ liệu server được giữ nguyên.`);
    await refresh();
  }

  async function compare(operation: OutboxOperation) {
    if (!account.uid) {
      setMessage("Cần đăng nhập Firebase để đọc document server tương ứng.");
      return;
    }
    setBusy(true);
    try {
      const changes = await pullAll();
      const ref = remoteDocumentRef(operation, account.uid);
      const remote = findRemoteChange(changes, ref);
      setDiffs((previous) => ({
        ...previous,
        [operation.id]: diffAgainstServer(operation.payload, remote),
      }));
      setMessage(
        remote
          ? `Đã tải ${ref.collection}/${ref.documentId} từ server để so sánh.`
          : `Không thấy ${ref.collection}/${ref.documentId} trên server (có thể đã bị xóa).`,
      );
    } catch (error) {
      setMessage(error instanceof Error ? error.message : String(error));
    } finally {
      setBusy(false);
    }
  }

  const conflicts = operations.filter((operation) => operation.status === "conflict");

  return (
    <>
      <div className="page-head">
        <h2>{t(uiLang, "syncView.title")}</h2>
        <p>
          Mỗi thay đổi được ghi vào outbox bền vững với operation ID, idempotency key và retry
          counter. Cloud Function hoặc server sync áp conflict policy phía server và ghi ledger
          idempotency trong cùng transaction.
        </p>
      </div>

      <div className="grid cols-3">
        <div className="card">
          <div className="stat">{sync?.pending ?? 0}</div>
          <div className="stat-label">Pending</div>
        </div>
        <div className="card">
          <div className="stat">{sync?.conflict ?? 0}</div>
          <div className="stat-label">Conflict</div>
        </div>
        <div className="card">
          <div className="stat">{sync?.failed ?? 0}</div>
          <div className="stat-label">Failed</div>
        </div>
      </div>

      <div className="card">
        <h3>Tài khoản Firebase</h3>
        {!account.configured && (
          <p className="error">
            Chưa có Firebase Web config trong bundle. Điền các biến VITE_FIREBASE_* trong .env và
            build lại. Không bao giờ nhập service-role key vào đây.
          </p>
        )}
        {account.signedIn ? (
          <>
            <p>
              Đang đăng nhập: <strong>{account.email}</strong>{" "}
              <span className="muted">UID {account.uid}</span>
            </p>
            <div className="toolbar">
              <button className="primary" disabled={busy} onClick={() => void drain()}>
                Đẩy outbox lên {account.selfHostedConfigured ? "Supabase" : "Firebase"}
              </button>
              {account.selfHostedConfigured && (
                <button className="secondary" disabled={busy} onClick={() => void migrateData()}>
                  Chuyển dữ liệu Firebase sang Supabase
                </button>
              )}
              <button className="secondary" disabled={busy} onClick={() => void preview()}>
                Xem dữ liệu server
              </button>
              <button
                className="secondary"
                onClick={() => {
                  clearSession();
                  setMessage("Đã đăng xuất khỏi thiết bị này.");
                  void refresh();
                }}
              >
                Đăng xuất
              </button>
            </div>
          </>
        ) : (
          <div className="row">
            <div>
              <label htmlFor="sync-email">Email</label>
              <input
                id="sync-email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="student@example.com"
              />
            </div>
            <div>
              <label htmlFor="sync-password">Mật khẩu</label>
              <input
                id="sync-password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </div>
            <button
              className="primary"
              disabled={busy}
              onClick={() => void authenticate("sign-in")}
            >
              Đăng nhập
            </button>
            <button
              className="secondary"
              disabled={busy}
              onClick={() => void authenticate("sign-up")}
            >
              Đăng ký
            </button>
          </div>
        )}
        {!account.functionsConfigured && !account.selfHostedConfigured && (
          <p className="notice">
            Chưa đặt VITE_FIREBASE_FUNCTIONS_BASE_URL hoặc VITE_SYNC_BASE_URL. Ghi cloud bị chặn để
            tránh ghi vượt quyền; hãy deploy Cloud Function hoặc server trước khi bật sync.
          </p>
        )}
        {account.selfHostedConfigured && (
          <p className="notice">
            Đang dùng Supabase qua server tại VITE_SYNC_BASE_URL. Server cần DATABASE_URL, Firebase
            ID token và bảng sync đã migrate. Nút chuyển dữ liệu chỉ nhập dữ liệu của tài khoản đang
            đăng nhập; cần chạy lại riêng cho từng tài khoản.
          </p>
        )}
        {message && <p className="notice">{message}</p>}
        <p className="muted">
          Lần sync thành công cuối: {sync?.lastSuccessfulSync ?? "chưa từng"} · Provider:{" "}
          {sync?.cloudProvider ?? "firebase"}
        </p>
      </div>

      {remotePreview !== null && (
        <div className="card">
          <h3>Dữ liệu từ cloud ({remotePreview.length} documents)</h3>
          <pre className="code scroll">{JSON.stringify(remotePreview, null, 2)}</pre>
          <p className="notice">
            Đây là bản xem trước read-only từ cloud (document đã chuẩn hóa collection/documentId và
            field). Ứng dụng chưa tự đồng nhất hóa document server vào SQLite để tránh ghi đè
            offline change; conflict được giữ lại trong outbox cho tới khi bạn xử lý thủ công.
          </p>
        </div>
      )}

      {conflicts.length > 0 && (
        <div className="card">
          <h3>Xung đột cần xử lý ({conflicts.length})</h3>
          <p className="notice">
            "Giữ local" tăng version lên serverVersion + 1 rồi đưa operation lại vào hàng đợi. "Bỏ
            local" xóa operation; dữ liệu trên server không bị ghi đè. "So sánh server" tải document
            hiện tại để xem khác biệt từng field trước khi quyết định. Với submission immutable, hãy
            tạo submission mới thay vì sửa bản cũ.
          </p>
          <table>
            <thead>
              <tr>
                <th>Operation</th>
                <th>Version</th>
                <th>Policy</th>
                <th>Lỗi từ server</th>
                <th>Payload</th>
                <th>Hành động</th>
              </tr>
            </thead>
            <tbody>
              {conflicts.map((operation) => {
                const versions = parseConflictVersions(operation.lastError);
                const fieldDiffs = diffs[operation.id];
                return (
                  <Fragment key={operation.id}>
                    <tr>
                      <td className="mono">
                        {operation.entityType}/{operation.entityId}
                      </td>
                      <td className="mono">
                        local {operation.version}
                        {versions.server !== null && ` · server ${versions.server}`}
                      </td>
                      <td className="mono">{operation.policy}</td>
                      <td>{operation.lastError ?? "Không có thông tin"}</td>
                      <td>
                        <details>
                          <summary>Xem</summary>
                          <pre className="code">{JSON.stringify(operation.payload, null, 2)}</pre>
                        </details>
                      </td>
                      <td>
                        <div className="toolbar">
                          <button className="secondary" onClick={() => void retry(operation)}>
                            Thử lại
                          </button>
                          <button
                            className="secondary"
                            disabled={busy}
                            onClick={() => void compare(operation)}
                          >
                            So sánh server
                          </button>
                          <button className="primary" onClick={() => void keepLocal(operation)}>
                            Giữ local
                          </button>
                          <button className="danger" onClick={() => void discardLocal(operation)}>
                            Bỏ local
                          </button>
                        </div>
                      </td>
                    </tr>
                    {fieldDiffs && (
                      <tr>
                        <td colSpan={6}>
                          <h4>So sánh field: local vs server</h4>
                          <table>
                            <thead>
                              <tr>
                                <th>Field</th>
                                <th>Local</th>
                                <th>Server</th>
                              </tr>
                            </thead>
                            <tbody>
                              {fieldDiffs.map((diff) => (
                                <tr key={diff.field} className={diff.same ? "muted" : ""}>
                                  <td className="mono">{diff.field}</td>
                                  <td>
                                    <code>{JSON.stringify(diff.local)}</code>
                                  </td>
                                  <td>
                                    <code>{JSON.stringify(diff.server)}</code>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                          <p className="muted">
                            Field trùng nhau hiển thị mờ. Ứng dụng không tự merge; bạn vẫn phải chọn
                            "Giữ local" hoặc "Bỏ local".
                          </p>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <div className="card">
        <h3>Outbox operations ({operations.length})</h3>
        {operations.length === 0 ? (
          <div className="empty-state">
            <strong>Chưa có operation nào</strong>
            Các thay đổi cục bộ sẽ xuất hiện ở đây khi cần đồng bộ.
          </div>
        ) : (
          <pre className="code scroll">{JSON.stringify(operations, null, 2)}</pre>
        )}
      </div>
    </>
  );
}
