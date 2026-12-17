import { useEffect, useState } from "react";
import { firebaseStatus } from "../adapters/firebase";
import { platform } from "../adapters/platform";
import { t, type UiLanguage } from "../i18n";

interface Props {
  onError: (message: string) => void;
  onReloadToolchains: () => void;
  onNavigateSync: () => void;
  uiLang?: UiLanguage;
}

interface ToolchainSetting {
  compilerPath?: string;
  debuggerPath?: string;
}

export function SettingsView({
  onError,
  onReloadToolchains,
  onNavigateSync,
  uiLang = "vi",
}: Props) {
  const [compilerPath, setCompilerPath] = useState("");
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [autoSync, setAutoSync] = useState(false);
  const [syncMode, setSyncMode] = useState<"offline" | "cloud">("offline");
  const [backupPath, setBackupPath] = useState("");
  const [message, setMessage] = useState("");
  const account = firebaseStatus();

  useEffect(() => {
    void (async () => {
      try {
        const rawToolchain = await platform.getSetting("toolchain");
        const toolchain: ToolchainSetting = rawToolchain ? JSON.parse(rawToolchain) : {};
        setCompilerPath(toolchain.compilerPath ?? "");
        setTheme((await platform.getSetting("ui.theme")) === "light" ? "light" : "dark");
        setAutoSync((await platform.getSetting("sync.auto")) === "true");
        setSyncMode((await platform.getSetting("sync.mode")) === "cloud" ? "cloud" : "offline");
      } catch (error) {
        onError(String(error));
      }
    })();
  }, [onError]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  async function save() {
    try {
      const previous = await platform.getSetting("toolchain");
      const toolchain: ToolchainSetting = previous ? JSON.parse(previous) : {};
      await platform.setSetting(
        "toolchain",
        JSON.stringify({ ...toolchain, ...(compilerPath ? { compilerPath } : {}) }),
      );
      await platform.setSetting("ui.theme", theme);
      await platform.setSetting("sync.auto", String(autoSync));
      await platform.setSetting("sync.mode", syncMode);
      setMessage("Cài đặt đã được lưu (có phiên bản) và đã đưa vào outbox.");
      onReloadToolchains();
    } catch (error) {
      onError(String(error));
    }
  }

  async function backup() {
    if (!backupPath.trim()) {
      setMessage("Nhập đường dẫn đích trước khi sao lưu.");
      return;
    }
    try {
      await platform.backup(backupPath.trim());
      setMessage(`Đã sao lưu SQLite tới ${backupPath.trim()}`);
    } catch (error) {
      onError(String(error));
    }
  }

  return (
    <>
      <div className="page-head">
        <h2>{t(uiLang, "settingsView.title")}</h2>
      </div>

      <div className="card">
        <h3>Giao diện và biên dịch</h3>
        <div className="row">
          <div>
            <label htmlFor="setting-theme">Giao diện</label>
            <select
              id="setting-theme"
              value={theme}
              onChange={(event) => setTheme(event.target.value as "dark" | "light")}
            >
              <option value="dark">Tối</option>
              <option value="light">Sáng</option>
            </select>
          </div>
          <div>
            <label htmlFor="setting-compiler">Đường dẫn g++ / clang++</label>
            <input
              id="setting-compiler"
              value={compilerPath}
              onChange={(event) => setCompilerPath(event.target.value)}
              placeholder="Để trống để tự detect từ PATH"
            />
          </div>
        </div>
        <div className="row" style={{ marginTop: 12 }}>
          <div>
            <label htmlFor="setting-sync-mode">Chế độ đồng bộ</label>
            <select
              id="setting-sync-mode"
              value={syncMode}
              onChange={(event) => setSyncMode(event.target.value as "offline" | "cloud")}
            >
              <option value="offline">Chỉ máy này (offline)</option>
              <option value="cloud">Cloud (Firebase)</option>
            </select>
          </div>
          <div>
            <label htmlFor="setting-auto-sync">Tự động đẩy outbox</label>
            <select
              id="setting-auto-sync"
              value={String(autoSync)}
              onChange={(event) => setAutoSync(event.target.value === "true")}
            >
              <option value="false">Tắt</option>
              <option value="true">Bật (khi có phiên đăng nhập)</option>
            </select>
          </div>
        </div>
        <div className="toolbar" style={{ marginTop: 16 }}>
          <button className="primary" onClick={() => void save()}>
            Lưu cài đặt
          </button>
        </div>
      </div>

      <div className="card">
        <h3>Tài khoản</h3>
        <p>
          {account.signedIn ? (
            <>
              Đang đăng nhập: <strong>{account.email}</strong> · UID{" "}
              <span className="mono">{account.uid}</span>
            </>
          ) : (
            "Chưa đăng nhập. Dữ liệu vẫn được lưu local và xếp hàng trong outbox."
          )}
        </p>
        <button className="secondary" onClick={onNavigateSync}>
          Quản lý đăng nhập / Đồng bộ
        </button>
      </div>

      <div className="card">
        <h3>Sao lưu SQLite</h3>
        <div className="row">
          <div>
            <label htmlFor="backup-path">Đường dẫn file đích (.db)</label>
            <input
              id="backup-path"
              value={backupPath}
              onChange={(event) => setBackupPath(event.target.value)}
              placeholder="Ví dụ: D:\backup\cz_code.db"
            />
          </div>
          <div style={{ flex: 0 }}>
            <button className="secondary" onClick={() => void backup()}>
              Sao lưu
            </button>
          </div>
        </div>
        <p className="muted">Dùng VACUUM INTO trong SQLite; bản web preview không có SQLite.</p>
      </div>

      {message && <p className="notice">{message}</p>}
    </>
  );
}
