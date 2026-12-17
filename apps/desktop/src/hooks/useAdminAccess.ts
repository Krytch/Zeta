import { useEffect, useState } from "react";
import { currentIdToken, firebaseStatus } from "../adapters/firebase";

type AdminAccess =
  | { status: "checking" }
  | { status: "denied" }
  | { status: "admin" }
  | { status: "error"; message: string };

const API_BASE = String(import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/$/, "");

async function checkAdminAccess(): Promise<boolean> {
  if (!API_BASE) return false;

  const [token, account] = await Promise.all([currentIdToken(), firebaseStatus()]);
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (account.uid) headers["X-Admin-Uid"] = account.uid;

  const response = await fetch(`${API_BASE}/api/admin/overview`, { headers });
  if (response.status === 401 || response.status === 403) return false;
  if (!response.ok)
    throw new Error(`Không xác minh được quyền quản trị (HTTP ${response.status}).`);

  const result: unknown = await response.json();
  if (
    typeof result !== "object" ||
    result === null ||
    !("role" in result) ||
    (result.role !== "admin" && result.role !== "local-dev-admin")
  ) {
    throw new Error("Máy chủ trả về thông tin quyền quản trị không hợp lệ.");
  }
  return true;
}

export function useAdminAccess(): AdminAccess {
  const [access, setAccess] = useState<AdminAccess>({ status: "checking" });

  useEffect(() => {
    let active = true;
    void checkAdminAccess()
      .then((isAdmin) => {
        if (active) setAccess({ status: isAdmin ? "admin" : "denied" });
      })
      .catch((cause: unknown) => {
        if (active) {
          setAccess({
            status: "error",
            message: cause instanceof Error ? cause.message : String(cause),
          });
        }
      });
    return () => {
      active = false;
    };
  }, []);

  return access;
}
