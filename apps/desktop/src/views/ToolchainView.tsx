import { useEffect, useState } from "react";
import type { CompilerProfile, ToolchainInfo } from "@platform/shared-types";
import { platform } from "../adapters/platform";
import { t, type UiLanguage } from "../i18n";

interface Props {
  toolchains: ToolchainInfo[];
  profiles: CompilerProfile[];
  onReload: () => void;
  onError: (message: string) => void;
  uiLang?: UiLanguage;
}

export function ToolchainView({ toolchains, profiles, onReload, onError, uiLang = "vi" }: Props) {
  const [compilerPath, setCompilerPath] = useState("");
  const [debuggerPath, setDebuggerPath] = useState("");
  const [profileId, setProfileId] = useState("learning");
  const [customFlags, setCustomFlags] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    platform
      .getSetting("toolchain")
      .then((raw) => {
        if (!raw) return;
        try {
          const parsed = JSON.parse(raw) as Record<string, unknown>;
          setCompilerPath(String(parsed.compilerPath ?? ""));
          setDebuggerPath(String(parsed.debuggerPath ?? ""));
          setProfileId(String(parsed.profileId ?? "learning"));
          setCustomFlags(String(parsed.customFlags ?? ""));
        } catch {
          onError("Cài đặt toolchain không hợp lệ, sẽ dùng giá trị mặc định.");
        }
      })
      .catch((error: unknown) => onError(String(error)));
  }, [onError]);

  async function save() {
    try {
      const version = await platform.setSetting(
        "toolchain",
        JSON.stringify({
          compilerPath,
          debuggerPath,
          profileId,
          customFlags,
          standard: "c++17",
        }),
      );
      setMessage(`Đã lưu cấu hình toolchain (phiên bản ${version}).`);
      onReload();
    } catch (error) {
      onError(String(error));
    }
  }

  return (
    <>
      <div className="page-head">
        <h2>{t(uiLang, "toolchainView.title")}</h2>
        <p>
          Phát hiện compiler, debugger và build tool trên PATH. Desktop dùng chính binary bạn chọn;
          không tải xuống binary không rõ nguồn gốc.
        </p>
      </div>

      <div className="card">
        <h3>Các công cụ được phát hiện</h3>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Công cụ</th>
                <th>Phiên bản</th>
                <th>Đường dẫn</th>
                <th>Trạng thái</th>
              </tr>
            </thead>
            <tbody>
              {toolchains.map((tool) => (
                <tr key={tool.kind}>
                  <td>{tool.name}</td>
                  <td className="mono">{tool.version || "—"}</td>
                  <td className="mono">{tool.path || "—"}</td>
                  <td>
                    {tool.available ? (
                      <span className={tool.compatible ? "ok" : ""}>
                        {tool.compatible ? "sẵn sàng" : "không tương thích"}
                      </span>
                    ) : (
                      "chưa cài"
                    )}
                    {tool.note && <div className="muted">{tool.note}</div>}
                  </td>
                </tr>
              ))}
              {toolchains.length === 0 && (
                <tr>
                  <td colSpan={4}>Browser preview: toolchain chỉ có trên desktop.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <h3>Cấu hình profile</h3>
        <div className="row">
          <div>
            <label>Compiler path (g++ / clang++)</label>
            <input
              value={compilerPath}
              onChange={(e) => setCompilerPath(e.target.value)}
              placeholder="C:\\msys64\\ucrt64\\bin\\g++.exe"
            />
          </div>
          <div>
            <label>Debugger path</label>
            <input
              value={debuggerPath}
              onChange={(e) => setDebuggerPath(e.target.value)}
              placeholder="gdb.exe"
            />
          </div>
        </div>
        <div className="row" style={{ marginTop: 10 }}>
          <div>
            <label>Compilation profile</label>
            <select value={profileId} onChange={(e) => setProfileId(e.target.value)}>
              {profiles.map((profile) => (
                <option key={profile.id} value={profile.id}>
                  {profile.labelVi} — {profile.descriptionVi}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label>Custom flags</label>
            <input
              value={customFlags}
              onChange={(e) => setCustomFlags(e.target.value)}
              placeholder="-O2 -Wall"
            />
          </div>
          <button className="primary" onClick={() => void save()}>
            Lưu cấu hình
          </button>
        </div>
        {message && <p className="muted">{message}</p>}
      </div>

      <div className="card">
        <h3>Trình hướng dẫn cài đặt MSYS2 UCRT64 (Windows)</h3>
        <ol className="muted" style={{ lineHeight: 1.9 }}>
          <li>
            Tải và cài MSYS2 từ{" "}
            <button className="link-button" onClick={() => void platform.openExternal("https://www.msys2.org/")}>
              msys2.org
            </button>{" "}
            (nguồn chính thức).
          </li>
          <li>
            Mở “MSYS2 UCRT64”, chạy <code className="mono">pacman -Syu</code>, đóng và mở lại khi
            được yêu cầu.
          </li>
          <li>
            Chạy <code className="mono">pacman -S mingw-w64-ucrt-x86_64-gcc gdb</code> để cài g++ và
            gdb.
          </li>
          <li>
            Thêm <code className="mono">C:\\msys64\\ucrt64\\bin</code> vào PATH hoặc dán đường dẫn
            g++.exe vào ô phía trên.
          </li>
          <li>Chạy lại ứng dụng và kiểm tra bảng “Các công cụ được phát hiện”.</li>
        </ol>
        <p className="notice">
          Profile Sanitizer cần toolchain hỗ trợ ASan/UBSan. MinGW-w64 cũ có thể không hỗ trợ đầy
          đủ; ứng dụng sẽ hiển thị kết quả biên dịch thật thay vì giả lập thành công.
        </p>
      </div>
    </>
  );
}
