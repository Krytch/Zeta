import type { OutboxOperation, SyncSnapshot } from "@platform/shared-types";
import { dueOperations, markFailed, syncSnapshot } from "./index.ts";
import type { CloudSyncProvider, FirebaseWebConfig } from "./index.ts";

export interface AuthSession {
  idToken: string;
  refreshToken: string;
  expiresAt: string;
  localId: string;
  email: string;
}

type FetchLike = typeof fetch;

export interface FirebaseAuthClient {
  signIn(email: string, password: string): Promise<AuthSession>;
  signUp(email: string, password: string): Promise<AuthSession>;
  refresh(session: AuthSession): Promise<AuthSession>;
}

interface IdentityToolkitResponse {
  idToken?: string;
  refreshToken?: string;
  expiresIn?: string;
  localId?: string;
  email?: string;
  error?: { message?: string };
}

function identityUrl(action: string, config: FirebaseWebConfig): string {
  return `https://identitytoolkit.googleapis.com/v1/accounts:${action}?key=${encodeURIComponent(config.apiKey)}`;
}

function toSession(data: IdentityToolkitResponse): AuthSession {
  if (!data.idToken || !data.refreshToken || !data.localId) {
    throw new Error(data.error?.message ?? "Firebase Auth did not return a usable session");
  }
  const seconds = Number(data.expiresIn ?? "3600");
  return {
    idToken: data.idToken,
    refreshToken: data.refreshToken,
    expiresAt: new Date(
      Date.now() + (Number.isFinite(seconds) ? seconds : 3600) * 1000,
    ).toISOString(),
    localId: data.localId,
    email: data.email ?? "",
  };
}

/** Firebase Auth over the public REST API. No service-role credential is accepted. */
export function createFirebaseAuthClient(
  config: FirebaseWebConfig,
  fetchImpl: FetchLike = fetch,
): FirebaseAuthClient {
  async function call(action: string, body: Record<string, unknown>): Promise<AuthSession> {
    const response = await fetchImpl(identityUrl(action, config), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = (await response.json()) as IdentityToolkitResponse;
    if (!response.ok)
      throw new Error(data.error?.message ?? `Firebase Auth HTTP ${response.status}`);
    return toSession(data);
  }

  return {
    signIn: (email, password) =>
      call("signInWithPassword", { email, password, returnSecureToken: true }),
    signUp: (email, password) => call("signUp", { email, password, returnSecureToken: true }),
    async refresh(session) {
      const response = await fetchImpl(
        `https://securetoken.googleapis.com/v1/token?key=${encodeURIComponent(config.apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({
            grant_type: "refresh_token",
            refresh_token: session.refreshToken,
          }).toString(),
        },
      );
      const data = (await response.json()) as IdentityToolkitResponse & {
        user_id?: string;
        access_token?: string;
        refresh_token?: string;
      };
      if (!response.ok || !data.access_token) {
        throw new Error(data.error?.message ?? "Không làm mới được phiên Firebase");
      }
      return {
        idToken: data.access_token,
        refreshToken: data.refresh_token ?? session.refreshToken,
        expiresAt: new Date(Date.now() + 3600_000).toISOString(),
        localId: data.user_id ?? session.localId,
        email: session.email,
      };
    },
  };
}

export interface FirebaseSyncOptions {
  config: FirebaseWebConfig;
  getSession: () => AuthSession | null;
  /** Cloud Function HTTPS endpoint. Recommended: all writes are policy-checked server-side. */
  functionsBaseUrl?: string;
  /** Direct Firestore writes are opt-in and only safe with owner-scoped rules. */
  allowDirectFirestoreWrites?: boolean;
  fetchImpl?: FetchLike;
}

function firestoreDocUrl(
  config: FirebaseWebConfig,
  path: string,
  query: Record<string, string> = {},
): string {
  const url = new URL(
    `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(config.projectId)}/databases/(default)/documents/${path}`,
  );
  for (const [key, value] of Object.entries(query)) url.searchParams.set(key, value);
  return url.toString();
}

function toFirestoreValue(value: unknown): Record<string, unknown> {
  if (value === null || value === undefined) return { nullValue: null };
  if (typeof value === "boolean") return { booleanValue: value };
  if (typeof value === "number") return { integerValue: String(Math.trunc(value)) };
  if (typeof value === "string") return { stringValue: value };
  if (Array.isArray(value)) return { arrayValue: { values: value.map(toFirestoreValue) } };
  return { mapValue: { fields: toFirestoreFields(value as Record<string, unknown>) } };
}

function toFirestoreFields(payload: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(payload).map(([key, value]) => [key, toFirestoreValue(value)]),
  );
}

function documentPath(op: OutboxOperation, uid: string): string {
  const safe = encodeURIComponent(op.entityId);
  switch (op.entityType) {
    case "settings":
      return `users/${uid}/settings/${safe}`;
    case "note":
      return `users/${uid}/notes/${safe}`;
    case "project":
      return `users/${uid}/projects/${safe}`;
    case "progress":
      return `users/${uid}/progress/${encodeURIComponent(op.id)}`;
    case "bookmark":
      return `users/${uid}/bookmarks/${safe}`;
    case "submission":
      return `submissions/${safe}`;
  }
}

function fromFirestoreValue(value: unknown): unknown {
  const record = (value ?? {}) as Record<string, unknown>;
  if ("nullValue" in record) return null;
  if ("booleanValue" in record) return record.booleanValue;
  if ("integerValue" in record) return Number(record.integerValue);
  if ("doubleValue" in record) return Number(record.doubleValue);
  if ("stringValue" in record) return record.stringValue;
  if ("timestampValue" in record) return record.timestampValue;
  if ("arrayValue" in record) {
    const values = (record.arrayValue as { values?: unknown[] } | undefined)?.values ?? [];
    return values.map(fromFirestoreValue);
  }
  if ("mapValue" in record) {
    const fields = (record.mapValue as { fields?: Record<string, unknown> } | undefined)?.fields;
    return fromFirestoreFields(fields ?? {});
  }
  return undefined;
}

function fromFirestoreFields(fields: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(fields).map(([key, value]) => [key, fromFirestoreValue(value)]),
  );
}

/**
 * Converts a Firestore REST document into the same normalized shape the self-hosted
 * provider returns: `{ collection, documentId, ...fields, updatedAt }`.
 */
function normalizeFirestoreDocument(raw: unknown): Record<string, unknown> | null {
  const record = (raw ?? {}) as {
    name?: unknown;
    fields?: unknown;
    updateTime?: unknown;
  };
  if (typeof record.name !== "string") return null;
  const path = record.name.split("/documents/")[1];
  const parts = path?.split("/") ?? [];
  const nested = parts[0] === "users";
  const collection = nested ? `users/${parts[1]}/${parts[2]}` : (parts[0] ?? "");
  const documentId = nested ? parts[3] : parts[1];
  if (!collection || !documentId) return null;
  const fields = fromFirestoreFields((record.fields ?? {}) as Record<string, unknown>);
  const updatedAt = record.updateTime ?? fields.updatedAt;
  return {
    ...fields,
    collection,
    documentId,
    ...(typeof updatedAt === "string" ? { updatedAt } : {}),
  };
}

/**
 * Firebase cloud provider. Push goes through a Cloud Function by default so every
 * conflict policy is applied once, server-side. Pull reads Firestore with the user's
 * own ID token. The function must record idempotency keys in the same transaction.
 */
export function createFirebaseCloudProvider(options: FirebaseSyncOptions): CloudSyncProvider {
  const fetchImpl = options.fetchImpl ?? fetch;

  function requireSession(): AuthSession {
    const session = options.getSession();
    if (!session) throw new Error("Ch?a ??ng nh?p Firebase. V?o m?n h?nh ??ng b? ?? ??ng nh?p.");
    return session;
  }

  return {
    kind: "firebase",
    async push(operations) {
      const session = requireSession();
      const headers = {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.idToken}`,
      };
      if (options.functionsBaseUrl) {
        const response = await fetchImpl(
          `${options.functionsBaseUrl.replace(/\/$/, "")}/syncOutbox`,
          {
            method: "POST",
            headers,
            body: JSON.stringify({
              operations,
              uid: session.localId,
            }),
          },
        );
        const data = (await response.json()) as {
          accepted?: string[];
          rejected?: Array<{ id: string; error: string }>;
          error?: string;
        };
        if (!response.ok) throw new Error(data.error ?? `Sync function HTTP ${response.status}`);
        return {
          accepted: data.accepted ?? [],
          rejected: data.rejected ?? [],
        };
      }
      if (!options.allowDirectFirestoreWrites) {
        throw new Error("Chưa cấu hình Cloud Function syncOutbox hoặc direct Firestore writes.");
      }
      const accepted: string[] = [];
      const rejected: Array<{ id: string; error: string }> = [];
      for (const op of operations) {
        const fields = toFirestoreFields({
          ...op.payload,
          entityId: op.entityId,
          entityType: op.entityType,
          opType: op.opType,
          version: op.version,
          idempotencyKey: op.idempotencyKey,
          updatedAt: op.createdAt,
          ...(op.entityType === "submission" ? { uid: session.localId } : {}),
        });
        const response = await fetchImpl(
          firestoreDocUrl(options.config, documentPath(op, session.localId)),
          {
            method: "PATCH",
            headers,
            body: JSON.stringify({ fields }),
          },
        );
        if (response.ok) accepted.push(op.id);
        else rejected.push({ id: op.id, error: `Firestore HTTP ${response.status}` });
      }
      return { accepted, rejected };
    },
    async pull(since) {
      const session = requireSession();
      const collections = ["settings", "notes", "projects", "progress", "bookmarks"];
      const changes: Record<string, unknown>[] = [];
      const sinceMs = since ? Date.parse(since) : Number.NaN;
      for (const collection of collections) {
        let pageToken: string | null = null;
        do {
          const response = await fetchImpl(
            firestoreDocUrl(options.config, `users/${session.localId}/${collection}`, {
              orderBy: "updatedAt",
              limit: "500",
              ...(pageToken ? { pageToken } : {}),
            }),
            { headers: { Authorization: `Bearer ${session.idToken}` } },
          );
          if (!response.ok) {
            throw new Error(`Firestore pull ${collection} failed: HTTP ${response.status}`);
          }
          const data = (await response.json()) as {
            documents?: unknown[];
            nextPageToken?: string;
          };
          for (const raw of data.documents ?? []) {
            const normalized = normalizeFirestoreDocument(raw);
            if (!normalized) continue;
            if (Number.isFinite(sinceMs)) {
              const updatedMs = Date.parse(String(normalized.updatedAt ?? ""));
              if (Number.isFinite(updatedMs) && updatedMs <= sinceMs) continue;
            }
            changes.push(normalized);
          }
          pageToken = data.nextPageToken || null;
        } while (pageToken);
      }
      let offset = 0;
      while (true) {
        const response = await fetchImpl(
          `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(options.config.projectId)}/databases/(default)/documents:runQuery`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${session.idToken}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              structuredQuery: {
                from: [{ collectionId: "submissions" }],
                where: {
                  fieldFilter: {
                    field: { fieldPath: "uid" },
                    op: "EQUAL",
                    value: { stringValue: session.localId },
                  },
                },
                orderBy: [{ field: { fieldPath: "__name__" }, direction: "ASCENDING" }],
                limit: 500,
                offset,
              },
            }),
          },
        );
        if (!response.ok) {
          throw new Error(`Firestore pull submissions failed: HTTP ${response.status}`);
        }
        const rows = (await response.json()) as Array<{ document?: unknown }>;
        const documents = rows.flatMap((row) => (row.document ? [row.document] : []));
        for (const raw of documents) {
          const normalized = normalizeFirestoreDocument(raw);
          if (!normalized) continue;
          if (Number.isFinite(sinceMs)) {
            const updatedMs = Date.parse(String(normalized.updatedAt ?? ""));
            if (Number.isFinite(updatedMs) && updatedMs <= sinceMs) continue;
          }
          changes.push(normalized);
        }
        if (documents.length < 500) break;
        offset += documents.length;
      }
      return { changes, serverTime: new Date().toISOString() };
    },
    async health() {
      const session = options.getSession();
      if (!session) return { ok: false, detail: "Ch?a ??ng nh?p" };
      return { ok: true, detail: `Firebase project ${options.config.projectId}` };
    },
  };
}

export interface OutboxStore {
  due(now: string): Promise<OutboxOperation[]>;
  all(): Promise<OutboxOperation[]>;
  update(operation: OutboxOperation): Promise<void>;
  setSyncState(key: string, value: string): Promise<void>;
}

export interface DrainResult {
  snapshot: SyncSnapshot;
  pushed: number;
  rejected: number;
}

/** Push every due operation. Rejected work stays in the outbox with a retry/backoff marker. */
export async function drainOutbox(
  store: OutboxStore,
  provider: CloudSyncProvider,
  options: {
    now?: string;
    online?: boolean;
    deviceId: string;
    lastSuccessfulSync: string | null;
  },
): Promise<DrainResult> {
  const now = options.now ?? new Date().toISOString();
  const due = dueOperations(await store.due(now), now);
  let pushed = 0;
  let rejected = 0;
  let lastSuccessfulSync = options.lastSuccessfulSync;

  if (due.length > 0) {
    const result = await provider.push(due);
    const accepted = new Set(result.accepted);
    const rejectedById = new Map(result.rejected.map((item) => [item.id, item.error]));
    for (const operation of due) {
      if (accepted.has(operation.id)) {
        await store.update({ ...operation, status: "synced", lastError: null });
        pushed += 1;
        lastSuccessfulSync = now;
        continue;
      }
      const error = rejectedById.get(operation.id) ?? "Kh?ng nh?n ???c ack t? cloud";
      const conflict = /conflict|version|409/i.test(error);
      const next = conflict
        ? { ...operation, status: "conflict" as const, lastError: error }
        : markFailed(operation, error, now);
      await store.update(next);
      rejected += 1;
    }
  }

  return {
    snapshot: syncSnapshot(
      await store.all(),
      options.online ?? true,
      options.deviceId,
      lastSuccessfulSync,
    ),
    pushed,
    rejected,
  };
}
