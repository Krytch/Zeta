import { describe, expect, it, vi } from "vitest";
import type { OutboxOperation } from "@platform/shared-types";
import {
  createFirebaseAuthClient,
  createFirebaseCloudProvider,
  drainOutbox,
  type AuthSession,
  type OutboxStore,
} from "./firebase";
import { readFirebaseWebConfig } from "./index";

const config = {
  apiKey: "public-web-key",
  authDomain: "demo-cp.firebaseapp.com",
  projectId: "demo-cp",
  storageBucket: "demo-cp.appspot.com",
  messagingSenderId: "123",
  appId: "1:123:web:abc",
};

const session: AuthSession = {
  idToken: "id-token",
  refreshToken: "refresh-token",
  expiresAt: "2030-01-01T00:00:00.000Z",
  localId: "uid-1",
  email: "student@example.com",
};

function operation(id: string, overrides: Partial<OutboxOperation> = {}): OutboxOperation {
  return {
    id,
    entityId: `entity-${id}`,
    entityType: "note",
    opType: "update",
    payload: { title: "Bài ghi chú" },
    policy: "versioned-conflict",
    idempotencyKey: `entity-${id}:1:update`,
    version: 1,
    createdAt: "2026-01-01T00:00:00.000Z",
    retryCount: 0,
    status: "pending",
    lastError: null,
    nextAttemptAt: null,
    ...overrides,
  };
}

describe("Firebase connector", () => {
  it("reads only public web identifiers", () => {
    expect(
      readFirebaseWebConfig({
        VITE_FIREBASE_API_KEY: config.apiKey,
        VITE_FIREBASE_AUTH_DOMAIN: config.authDomain,
        VITE_FIREBASE_PROJECT_ID: config.projectId,
        VITE_FIREBASE_STORAGE_BUCKET: config.storageBucket,
        VITE_FIREBASE_MESSAGING_SENDER_ID: config.messagingSenderId,
        VITE_FIREBASE_APP_ID: config.appId,
      }),
    ).toEqual(config);
  });

  it("signs in through Firebase Auth REST and rejects missing tokens", async () => {
    const fetchImpl = vi.fn(
      async () =>
        new Response(
          JSON.stringify({
            idToken: "fresh-token",
            refreshToken: "fresh-refresh",
            expiresIn: "3600",
            localId: "uid-1",
            email: "student@example.com",
          }),
          { status: 200 },
        ),
    ) as unknown as typeof fetch;
    const auth = createFirebaseAuthClient(config, fetchImpl);
    const result = await auth.signIn("student@example.com", "password");
    expect(result.idToken).toBe("fresh-token");
    expect(fetchImpl).toHaveBeenCalledWith(
      expect.stringContaining("accounts:signInWithPassword"),
      expect.objectContaining({ method: "POST" }),
    );

    const badFetch = vi.fn(
      async () =>
        new Response(JSON.stringify({ error: { message: "INVALID_PASSWORD" } }), { status: 400 }),
    ) as unknown as typeof fetch;
    await expect(
      createFirebaseAuthClient(config, badFetch).signIn("a@b.c", "wrong"),
    ).rejects.toThrow("INVALID_PASSWORD");
  });

  it("pushes operations with an ID token and pulls normalized user documents", async () => {
    const calls: Array<{ url: string; init: RequestInit | undefined }> = [];
    const document = {
      name: "projects/demo-cp/databases/(default)/documents/users/uid-1/notes/entity-op_1",
      fields: {
        title: { stringValue: "Bài ghi chú" },
        version: { integerValue: "3" },
      },
      updateTime: "2026-01-01T00:00:00.000Z",
    };
    const fetchImpl = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      calls.push({ url, init });
      if (url.includes("syncOutbox")) {
        return new Response(JSON.stringify({ accepted: ["op_1"], rejected: [] }), { status: 200 });
      }
      if (url.includes(":runQuery")) return new Response(JSON.stringify([]), { status: 200 });
      return new Response(JSON.stringify({ documents: [document] }), { status: 200 });
    }) as unknown as typeof fetch;
    const provider = createFirebaseCloudProvider({
      config,
      getSession: () => session,
      functionsBaseUrl: "https://us-central1-demo-cp.cloudfunctions.net",
      fetchImpl,
    });
    const push = await provider.push([operation("op_1")]);
    expect(push.accepted).toEqual(["op_1"]);
    const headers = calls[0]?.init?.headers as Record<string, string> | undefined;
    expect(headers?.Authorization).toBe("Bearer id-token");

    const pull = await provider.pull(null);
    expect(pull.changes).toHaveLength(5);
    expect(pull.changes[0]).toMatchObject({
      collection: "users/uid-1/notes",
      documentId: "entity-op_1",
      title: "Bài ghi chú",
      version: 3,
      updatedAt: "2026-01-01T00:00:00.000Z",
    });
    expect(
      calls.filter(
        (call) => call.url.includes("firestore.googleapis.com") && !call.url.includes(":runQuery"),
      ),
    ).toHaveLength(5);
    expect(calls.some((call) => call.url.includes(":runQuery"))).toBe(true);

    const newerOnly = await provider.pull("2026-02-01T00:00:00.000Z");
    expect(newerOnly.changes).toHaveLength(0);
  });

  it("continues Firestore pulls using page tokens", async () => {
    const calls: string[] = [];
    const first = {
      name: "projects/demo-cp/databases/(default)/documents/users/uid-1/settings/theme",
      fields: { value: { stringValue: "dark" } },
      updateTime: "2026-01-01T00:00:00.000Z",
    };
    const second = {
      name: "projects/demo-cp/databases/(default)/documents/users/uid-1/settings/font",
      fields: { value: { stringValue: "mono" } },
      updateTime: "2026-01-02T00:00:00.000Z",
    };
    const fetchImpl = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      calls.push(url);
      if (url.includes(":runQuery")) return new Response(JSON.stringify([]));
      if (url.includes("/settings?") && !url.includes("pageToken=")) {
        return new Response(JSON.stringify({ documents: [first], nextPageToken: "page-2" }));
      }
      if (url.includes("pageToken=page-2")) {
        return new Response(JSON.stringify({ documents: [second] }));
      }
      return new Response(JSON.stringify({ documents: [] }));
    }) as unknown as typeof fetch;
    const provider = createFirebaseCloudProvider({
      config,
      getSession: () => session,
      fetchImpl,
    });

    const result = await provider.pull(null);
    expect(result.changes).toHaveLength(2);
    expect(calls.some((url) => url.includes("pageToken=page-2"))).toBe(true);
  });

  it("refuses writes without a function endpoint unless direct writes are enabled", async () => {
    const provider = createFirebaseCloudProvider({ config, getSession: () => session });
    await expect(provider.push([operation("op_1")])).rejects.toThrow("Cloud Function");
  });
});

describe("outbox drain", () => {
  function store(initial: OutboxOperation[]): OutboxStore & { rows: OutboxOperation[] } {
    return {
      rows: [...initial],
      async due() {
        return this.rows.filter((row) => row.status === "pending");
      },
      async all() {
        return this.rows;
      },
      async update(next) {
        this.rows = this.rows.map((row) => (row.id === next.id ? next : row));
      },
      async setSyncState() {},
    };
  }

  it("keeps rejected operations durable and marks conflicts explicitly", async () => {
    const rows = [
      operation("op_ok"),
      operation("op_fail"),
      operation("op_conflict"),
      operation("op_synced", { status: "synced" }),
    ];
    const target = store(rows);
    const provider = createFirebaseCloudProvider({
      config,
      getSession: () => session,
      functionsBaseUrl: "https://example.invalid",
      fetchImpl: vi.fn(
        async () =>
          new Response(
            JSON.stringify({
              accepted: ["op_ok"],
              rejected: [
                { id: "op_fail", error: "network down" },
                { id: "op_conflict", error: "version conflict" },
              ],
            }),
            { status: 200 },
          ),
      ) as unknown as typeof fetch,
    });
    const result = await drainOutbox(target, provider, {
      now: "2026-01-02T00:00:00.000Z",
      deviceId: "device-1",
      lastSuccessfulSync: null,
    });
    expect(result.pushed).toBe(1);
    expect(result.rejected).toBe(2);
    expect(target.rows.find((row) => row.id === "op_ok")?.status).toBe("synced");
    expect(target.rows.find((row) => row.id === "op_fail")?.retryCount).toBe(1);
    expect(target.rows.find((row) => row.id === "op_fail")?.status).toBe("pending");
    expect(target.rows.find((row) => row.id === "op_conflict")?.status).toBe("conflict");
    expect(result.snapshot.pendingCount).toBe(1);
    expect(result.snapshot.conflictCount).toBe(1);
  });
});
