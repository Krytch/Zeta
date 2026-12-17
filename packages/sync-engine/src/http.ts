import type { OutboxOperation } from "@platform/shared-types";
import type { AuthSession } from "./firebase.ts";

export interface HttpSyncOptions {
  /** Base URL of the self-hosted server, e.g. https://sync.example.com */
  baseUrl: string;
  getSession(): AuthSession | null;
  fetchImpl?: typeof fetch;
}

function requiredSession(session: AuthSession | null): AuthSession {
  if (!session) throw new Error("Chưa đăng nhập; không thể đồng bộ với server self-hosted.");
  return session;
}

/**
 * Speaks the same wire contract as syncOutbox but sends operations to a self-hosted
 * HTTP server (SQLite or PostgreSQL behind that server). No credentials are embedded.
 */
export function createHttpSyncProvider(options: HttpSyncOptions) {
  const base = options.baseUrl.replace(/\/$/, "");
  if (!base) throw new Error("VITE_SYNC_BASE_URL is empty");
  const fetchImpl = options.fetchImpl ?? fetch;

  return {
    kind: "http" as const,
    async push(
      operations: readonly OutboxOperation[],
    ): Promise<{ accepted: readonly string[]; rejected: Array<{ id: string; error: string }> }> {
      const session = requiredSession(options.getSession());
      const response = await fetchImpl(`${base}/api/syncOutbox`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.idToken}`,
        },
        body: JSON.stringify({ operations, uid: session.localId }),
      });
      if (!response.ok)
        throw new Error(
          `Self-hosted sync thất bại: HTTP ${response.status} ${await response.text()}`,
        );
      const result = (await response.json()) as {
        accepted?: string[];
        rejected?: Array<{ id: string; error: string }>;
      };
      return {
        accepted: Array.isArray(result.accepted) ? result.accepted : [],
        rejected: Array.isArray(result.rejected) ? result.rejected : [],
      };
    },
    async pull(since: string | null): Promise<{ changes: unknown[]; serverTime: string }> {
      const session = requiredSession(options.getSession());
      const query = since ? `?since=${encodeURIComponent(since)}` : "";
      const response = await fetchImpl(`${base}/api/syncState${query}`, {
        headers: { Authorization: `Bearer ${session.idToken}` },
      });
      if (!response.ok)
        throw new Error(
          `Self-hosted pull thất bại: HTTP ${response.status} ${await response.text()}`,
        );
      const result = (await response.json()) as { changes?: unknown[]; serverTime?: string };
      return {
        changes: Array.isArray(result.changes) ? result.changes : [],
        serverTime: result.serverTime ?? since ?? new Date().toISOString(),
      };
    },
    async health(): Promise<{ ok: boolean; detail: string }> {
      const response = await fetchImpl(`${base}/api/health`);
      const result = (await response.json().catch(() => ({}))) as { ok?: boolean };
      return {
        ok: response.ok && result.ok === true,
        detail: `self-hosted ${base} (HTTP ${response.status})`,
      };
    },
  };
}
