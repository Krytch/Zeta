import { describe, expect, it } from "vitest";
import { enqueue } from "./index";
import { createHttpSyncProvider } from "./http";
import type { AuthSession } from "./firebase";

const session: AuthSession = {
  idToken: "id-token",
  refreshToken: "refresh",
  expiresAt: "2030-01-01T00:00:00.000Z",
  localId: "uid-1",
  email: "student@example.com",
};

const operation = enqueue({
  entityId: "note_1",
  entityType: "note",
  opType: "update",
  payload: { title: "test" },
  version: 2,
  policy: "versioned-conflict",
});

describe("self-hosted HTTP sync provider", () => {
  it("sends the same operation contract with a bearer token", async () => {
    const calls: Array<{ url: string; init: RequestInit | undefined }> = [];
    const fetchImpl = (async (url: RequestInfo | URL, init?: RequestInit) => {
      calls.push({ url: String(url), init: init ?? undefined });
      if (String(url).includes("/api/syncOutbox")) {
        return new Response(JSON.stringify({ accepted: [operation.id], rejected: [] }), {
          status: 200,
        });
      }
      if (String(url).includes("/api/syncState")) {
        return new Response(
          JSON.stringify({ changes: [{ id: "note_1" }], serverTime: "2026-01-01T00:00:00.000Z" }),
          { status: 200 },
        );
      }
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }) as unknown as typeof fetch;
    const provider = createHttpSyncProvider({
      baseUrl: "https://sync.example.com/",
      getSession: () => session,
      fetchImpl,
    });
    expect(provider.kind).toBe("http");
    expect(await provider.push([operation])).toEqual({ accepted: [operation.id], rejected: [] });
    expect(await provider.pull(null)).toMatchObject({ changes: [{ id: "note_1" }] });
    expect((await provider.health()).ok).toBe(true);
    const pushCall = calls.find((call) => call.url.endsWith("/api/syncOutbox"));
    expect(pushCall?.init?.headers).toMatchObject({
      Authorization: "Bearer id-token",
      "Content-Type": "application/json",
    });
    expect(JSON.parse(String(pushCall?.init?.body)).uid).toBe("uid-1");
  });

  it("fails closed when there is no session", async () => {
    const provider = createHttpSyncProvider({
      baseUrl: "https://sync.example.com",
      getSession: () => null,
      fetchImpl: (async () => new Response("{}", { status: 200 })) as unknown as typeof fetch,
    });
    await expect(provider.push([operation])).rejects.toThrow("Chưa đăng nhập");
    await expect(provider.pull(null)).rejects.toThrow("Chưa đăng nhập");
  });
});
