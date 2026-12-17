import { useCallback, useEffect, useState } from "react";
import { CURRICULUM } from "@platform/curriculum";
import { BUILTIN_PROBLEMS } from "@platform/problems";
import type { ToolchainInfo } from "@platform/shared-types";
import { FIREBASE_PROJECTS, firebaseStatus } from "../adapters/firebase";
import { t, type UiLanguage } from "../i18n";
import { ProblemCatalogAdmin } from "./ProblemCatalogAdmin";

interface AuditEntry {
  id: string;
  actorUid: string;
  action: string;
  target: string;
  createdAt: string;
}

interface AdminOverview {
  ok: boolean;
  role: string;
  actorUid: string;
  lessonCount: number;
  problemCount: number;
  auditCount: number;
  recentAudits: AuditEntry[];
  judgeMode: string;
}

interface Props {
  toolchains: ToolchainInfo[];
  uiLang?: UiLanguage;
  onError: (message: string) => void;
}

const API_BASE = String(import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/$/, "");

export function AdminView({ toolchains, uiLang = "vi", onError }: Props) {
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [serverNote, setServerNote] = useState("");
  const [auditAction, setAuditAction] = useState("system_check");
  const fb = firebaseStatus();

  const loadOverview = useCallback(async () => {
    if (!API_BASE) {
      setServerNote(
        uiLang === "en"
          ? "Server API (VITE_API_BASE_URL) is not configured; showing local verified metrics only."
          : "Chưa cấu hình VITE_API_BASE_URL; chỉ hiển thị số liệu thực tế cục bộ.",
      );
      return;
    }
    try {
      const token = window.localStorage.getItem("cp-learning:firebaseIdToken");
      const res = await fetch(`${API_BASE}/api/admin/overview`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        setServerNote(body.error ?? `HTTP ${res.status}`);
        setOverview(null);
        return;
      }
      setOverview((await res.json()) as AdminOverview);
      setServerNote("");
    } catch (cause) {
      setServerNote(cause instanceof Error ? cause.message : String(cause));
    }
  }, [uiLang]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  async function recordAudit() {
    if (!API_BASE || !auditAction.trim()) return;
    try {
      const token = window.localStorage.getItem("cp-learning:firebaseIdToken");
      const res = await fetch(`${API_BASE}/api/admin/audit`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ action: auditAction.trim(), target: "admin-console" }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        onError(body.error ?? `HTTP ${res.status}`);
        return;
      }
      await loadOverview();
    } catch (cause) {
      onError(cause instanceof Error ? cause.message : String(cause));
    }
  }

  return (
    <>
      <div className="page-head">
        <h2>{t(uiLang, "admin.title")}</h2>
      </div>

      <div className="grid cols-3">
        <div className="card stat-card">
          <div className="stat">{CURRICULUM.lessons.length}</div>
          <div className="stat-label">
            {uiLang === "en" ? "Curriculum lessons" : "Bài học Curriculum"}
          </div>
        </div>
        <div className="card stat-card">
          <div className="stat">{BUILTIN_PROBLEMS.length}</div>
          <div className="stat-label">
            {uiLang === "en" ? "Built-in problems" : "Bài tập Built-in"}
          </div>
        </div>
        <div className="card stat-card">
          <div className="stat">
            {toolchains.filter((item) => item.available).length}/{toolchains.length}
          </div>
          <div className="stat-label">
            {uiLang === "en" ? "Available toolchains" : "Toolchain khả dụng"}
          </div>
        </div>
      </div>

      <div className="grid cols-2">
        <div className="card">
          <h3>Firebase 3-Project Status</h3>
          <p className="muted">
            Auth: <strong>{fb.signedIn ? (fb.email ?? fb.uid) : "Not signed in"}</strong>
          </p>
          <table>
            <thead>
              <tr>
                <th>Project</th>
                <th>ID</th>
                <th>Role</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(FIREBASE_PROJECTS).map(([key, info]) => (
                <tr key={key}>
                  <td className="mono">{key}</td>
                  <td className="mono">{info.projectId}</td>
                  <td>{info.role}</td>
                  <td>
                    <span className={`status-pill ${info.configured ? "ok" : ""}`}>
                      {info.configured ? "configured" : "env-pending"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="card">
          <h3>{uiLang === "en" ? "Server RBAC & Audit Log" : "RBAC Server & Nhật ký kiểm tra"}</h3>
          <div className="toolbar" style={{ marginBottom: 8 }}>
            <input
              aria-label="Audit action"
              value={auditAction}
              onChange={(e) => setAuditAction(e.target.value)}
            />
            <button className="primary" disabled={!API_BASE} onClick={() => void recordAudit()}>
              {t(uiLang, "admin.auditAction")}
            </button>
            <button className="secondary" onClick={() => void loadOverview()}>
              {t(uiLang, "admin.refresh")}
            </button>
          </div>
          {serverNote && <p className="muted">{serverNote}</p>}
          {overview && (
            <>
              <p className="muted">
                Role: <strong>{overview.role}</strong> · Actor:{" "}
                <span className="mono">{overview.actorUid}</span> · Judge:{" "}
                <span className="mono">{overview.judgeMode}</span>
              </p>
              <div className="scroll" style={{ maxHeight: 200 }}>
                <table>
                  <thead>
                    <tr>
                      <th>Actor</th>
                      <th>Action</th>
                      <th>Target</th>
                    </tr>
                  </thead>
                  <tbody>
                    {overview.recentAudits.map((entry) => (
                      <tr key={entry.id}>
                        <td className="mono">{entry.actorUid}</td>
                        <td>{entry.action}</td>
                        <td className="mono">{entry.target}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>

      <ProblemCatalogAdmin apiBase={API_BASE} uiLang={uiLang} onError={onError} />
    </>
  );
}
