import { describe, expect, it } from "vitest";
import { enqueue } from "@platform/sync-engine";
import {
  buildDocument,
  createPostgresSyncProvider,
  createPostgresWikiStore,
  ensurePostgresSyncSchema,
  ensureWikiArticlesSchema,
  type PoolClientLike,
  type PoolLike,
  type QueryResult,
  type WikiArticleRecord,
} from "./index";

interface FakeState {
  data: Record<string, unknown> | null;
  ledger: boolean;
  queries: string[];
  released: number;
}

class FakeClient implements PoolClientLike {
  constructor(private readonly state: FakeState) {}

  async query(text: string, params: readonly unknown[] = []): Promise<QueryResult> {
    this.state.queries.push(text);
    if (text.startsWith("SELECT data FROM sync_documents")) {
      return { rows: this.state.data ? [{ data: this.state.data }] : [] };
    }
    if (text.startsWith("SELECT 1 FROM outbox_processed")) {
      return { rows: this.state.ledger ? [{ one: 1 }] : [] };
    }
    if (text.startsWith("INSERT INTO sync_documents")) {
      this.state.data = JSON.parse(String(params[3])) as Record<string, unknown>;
      return { rows: [] };
    }
    if (text.startsWith("INSERT INTO outbox_processed")) {
      this.state.ledger = true;
      return { rows: [] };
    }
    return { rows: [] };
  }

  release(): void {
    this.state.released += 1;
  }
}

class FakePool implements PoolLike {
  constructor(readonly state: FakeState) {}

  async connect(): Promise<PoolClientLike> {
    return new FakeClient(this.state);
  }

  async query(text: string, params: readonly unknown[] = []): Promise<QueryResult> {
    return new FakeClient(this.state).query(text, params);
  }
}

const settingsOp = enqueue({
  entityId: "theme",
  entityType: "settings",
  opType: "update",
  payload: { key: "theme", fields: { value: "dark" } },
  version: 2,
  policy: "field-level-lww",
});

describe("PostgreSQL sync provider", () => {
  it("creates the Drizzle-compatible schema", async () => {
    const state: FakeState = { data: null, ledger: false, queries: [], released: 0 };
    await ensurePostgresSyncSchema(new FakePool(state));
    expect(state.queries.some((text) => text.includes("sync_documents"))).toBe(true);
    expect(state.queries.some((text) => text.includes("outbox_processed"))).toBe(true);
  });

  it("creates published-only Wiki access and locks user sync tables behind RLS", async () => {
    const state: FakeState = { data: null, ledger: false, queries: [], released: 0 };
    await ensurePostgresSyncSchema(new FakePool(state));
    await ensureWikiArticlesSchema(new FakePool(state));
    expect(
      state.queries.some((text) => text.includes("CREATE TABLE IF NOT EXISTS wiki_articles")),
    ).toBe(true);
    expect(state.queries.some((text) => text.includes("USING (status = 'published')"))).toBe(true);
    expect(state.queries).toContain("ALTER TABLE sync_documents ENABLE ROW LEVEL SECURITY");
    expect(state.queries).toContain("ALTER TABLE outbox_processed ENABLE ROW LEVEL SECURITY");
  });

  it("upserts Wiki articles transactionally", async () => {
    const state: FakeState = { data: null, ledger: false, queries: [], released: 0 };
    const store = createPostgresWikiStore(new FakePool(state));
    const article: WikiArticleRecord = {
      id: "binary-search",
      titleVi: "Tìm kiếm nhị phân",
      track: "cpp",
      status: "published",
    };
    await store.upsertMany([article]);
    expect(state.queries[0]).toBe("BEGIN");
    expect(state.queries.some((text) => text.startsWith("INSERT INTO wiki_articles"))).toBe(true);
    expect(state.queries).toContain("COMMIT");
    expect(state.released).toBe(1);
  });

  it("applies field-level LWW and writes the idempotency ledger in one transaction", async () => {
    const state: FakeState = { data: null, ledger: false, queries: [], released: 0 };
    const provider = createPostgresSyncProvider({ pool: new FakePool(state) });
    const result = await provider.push([settingsOp], "uid-1");
    expect(result.accepted).toEqual([settingsOp.id]);
    expect(state.data).toMatchObject({ value: "dark", version: 2 });
    expect(state.data?.fieldVersions).toMatchObject({ value: 2 });
    expect(state.ledger).toBe(true);
    expect(state.queries[0]).toBe("BEGIN");
    expect(state.queries).toContain("COMMIT");
    expect(state.released).toBe(1);
  });

  it("acks a duplicate key without overwriting the document", async () => {
    const state: FakeState = {
      data: { value: "dark", version: 2 },
      ledger: true,
      queries: [],
      released: 0,
    };
    const provider = createPostgresSyncProvider({ pool: new FakePool(state) });
    const result = await provider.push([settingsOp], "uid-1");
    expect(result.accepted).toEqual([settingsOp.id]);
    expect(state.data).toMatchObject({ value: "dark" });
    expect(state.queries.some((text) => text.startsWith("INSERT INTO sync_documents"))).toBe(false);
  });

  it("merges into the existing document like Firestore set(merge:true)", () => {
    const op = enqueue({
      entityId: "n1",
      entityType: "note",
      opType: "update",
      payload: { title: "mới" },
      version: 8,
      policy: "versioned-conflict",
    });
    expect(
      buildDocument(op, "uid-1", { data: { title: "cũ", body: "giữ lại" } }).data,
    ).toMatchObject({
      title: "mới",
      body: "giữ lại",
      version: 8,
    });
  });

  it("mirrors Cloud Function version conflicts", () => {
    const op = enqueue({
      entityId: "n1",
      entityType: "note",
      opType: "update",
      payload: { title: "cũ" },
      version: 3,
      policy: "versioned-conflict",
    });
    expect(() => buildDocument(op, "uid-1", { data: { version: 7 } })).toThrow(
      "version conflict (local=3, server=7)",
    );
    expect(
      buildDocument({ ...op, version: 8 }, "uid-1", { data: { version: 7 } }).data,
    ).toMatchObject({
      version: 8,
    });
  });

  it("rejects immutable submissions and server-authoritative writes", () => {
    const submission = enqueue({
      entityId: "s1",
      entityType: "submission",
      opType: "create",
      payload: { verdict: "AC" },
      version: 1,
      policy: "immutable",
    });
    expect(() => buildDocument(submission, "uid-1", { data: {} })).toThrow("immutable submission");
    const curriculumWrite = enqueue({
      entityId: "cpp-io",
      entityType: "note",
      opType: "update",
      payload: {},
      version: 2,
      policy: "server-authoritative",
    });
    expect(() => buildDocument(curriculumWrite, "uid-1", null)).toThrow("server-authoritative");
  });
});
