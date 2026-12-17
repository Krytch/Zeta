import { describe, expect, it } from "vitest";
import {
  MAX_RETRIES,
  diffAgainstServer,
  dueOperations,
  enqueue,
  findRemoteChange,
  markFailed,
  nextRetryDelay,
  parseConflictVersions,
  readFirebaseWebConfig,
  remoteDocumentRef,
  syncSnapshot,
} from "./index";

const base = enqueue({
  entityId: "note_1",
  entityType: "note",
  opType: "update",
  payload: { title: "test" },
  version: 3,
  policy: "versioned-conflict",
});

describe("outbox", () => {
  it("uses deterministic idempotency keys", () => {
    expect(base.idempotencyKey).toBe("note_1:3:update");
    expect(base.status).toBe("pending");
  });

  it("backs off and eventually stops retrying", () => {
    expect(nextRetryDelay(1)).toBe(2_000);
    expect(nextRetryDelay(2)).toBe(4_000);
    let op = base;
    for (let i = 0; i < MAX_RETRIES; ++i)
      op = markFailed(op, "network", "2026-01-01T00:00:00.000Z");
    expect(op.retryCount).toBe(MAX_RETRIES);
    expect(op.status).toBe("failed");
    expect(dueOperations([op])).toEqual([]);
  });

  it("does not lose offline writes in the status summary", () => {
    const snapshot = syncSnapshot([base], false, "device-a", null);
    expect(snapshot.status).toBe("offline");
    expect(snapshot.pendingCount).toBe(1);
  });

  it("parses version conflicts from the server error text", () => {
    expect(parseConflictVersions("version conflict (local=4, server=7)")).toEqual({
      local: 4,
      server: 7,
    });
    expect(parseConflictVersions("immutable submission already exists")).toEqual({
      local: null,
      server: null,
    });
    expect(parseConflictVersions(null)).toEqual({ local: null, server: null });
  });
});

describe("conflict comparison", () => {
  it("maps operations to the same collections the server writes", () => {
    expect(remoteDocumentRef(base, "uid-1")).toEqual({
      collection: "users/uid-1/notes",
      documentId: "note_1",
    });
    const progress = enqueue({
      entityId: "progress_1",
      entityType: "progress",
      opType: "update",
      payload: {},
      version: 2,
      policy: "field-level-lww",
    });
    const progressRef = remoteDocumentRef(progress, "uid-1");
    expect(progressRef).toEqual({
      collection: "users/uid-1/progress",
      documentId: progress.id,
    });
    expect(
      remoteDocumentRef({ id: "s1", entityType: "submission", entityId: "s1" }, "uid-1"),
    ).toEqual({ collection: "submissions", documentId: "s1" });
  });

  it("finds the matching remote document and ignores unrelated changes", () => {
    const ref = remoteDocumentRef(base, "uid-1");
    const changes = [
      { collection: "users/uid-1/settings", documentId: "theme", value: "dark" },
      { collection: ref.collection, documentId: "other", title: "khác" },
      { collection: ref.collection, documentId: ref.documentId, title: "server", version: 7 },
    ];
    expect(findRemoteChange(changes, ref)).toMatchObject({ title: "server" });
    expect(findRemoteChange(changes, { ...ref, documentId: "missing" })).toBeNull();
  });

  it("diffs local fields against the server document, flattening field-level payloads", () => {
    const diffs = diffAgainstServer(
      { key: "theme", fields: { value: "dark" }, version: 4 },
      {
        collection: "users/uid-1/settings",
        documentId: "theme",
        key: "theme",
        value: "light",
        version: 7,
        fieldVersions: { value: 7 },
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
    );
    expect(diffs).toEqual([
      { field: "key", local: "theme", server: "theme", same: true },
      { field: "value", local: "dark", server: "light", same: false },
      { field: "version", local: 4, server: 7, same: false },
    ]);
    expect(diffs.some((diff) => diff.field === "fieldVersions")).toBe(false);
  });

  it("marks a missing remote document as server-null instead of throwing", () => {
    expect(diffAgainstServer({ title: "local" }, null)).toEqual([
      { field: "title", local: "local", server: null, same: false },
    ]);
  });
});

describe("firebase configuration", () => {
  it("requires all web config fields and ignores service-role keys", () => {
    expect(readFirebaseWebConfig({})).toBeNull();
    const config = readFirebaseWebConfig({
      VITE_FIREBASE_API_KEY: "key",
      VITE_FIREBASE_AUTH_DOMAIN: "domain",
      VITE_FIREBASE_PROJECT_ID: "project",
      VITE_FIREBASE_STORAGE_BUCKET: "bucket",
      VITE_FIREBASE_MESSAGING_SENDER_ID: "sender",
      VITE_FIREBASE_APP_ID: "app",
      FIREBASE_SERVICE_ACCOUNT_JSON: "secret",
    });
    expect(config?.projectId).toBe("project");
    expect(JSON.stringify(config)).not.toContain("secret");
  });
});
