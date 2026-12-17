import { PGlite } from "@electric-sql/pglite";
import { enqueue } from "@platform/sync-engine";
import { afterEach, describe, expect, it } from "vitest";
import {
  createPostgresSyncProvider,
  ensurePostgresSyncSchema,
  type PoolClientLike,
  type PoolLike,
  type QueryResult,
} from "./index";

/**
 * PGlite is the real PostgreSQL engine compiled to WebAssembly: it exercises
 * jsonb, timestamptz, ON CONFLICT and transactions, but it is still in-process
 * and not a remote/multi-tenant server. Network auth/TLS remain unverified.
 */
function pglitePool(db: PGlite): PoolLike {
  const run = async (text: string, params: readonly unknown[] = []): Promise<QueryResult> => {
    const result = await db.query(text, params as unknown[]);
    return { rows: result.rows as Array<Record<string, unknown>> };
  };
  return {
    query: run,
    async connect(): Promise<PoolClientLike> {
      return { query: run, release: () => undefined };
    },
  };
}

const databases: PGlite[] = [];

async function createDatabase(): Promise<PGlite> {
  const db = new PGlite();
  databases.push(db);
  await db.waitReady;
  return db;
}

afterEach(async () => {
  await Promise.all(databases.splice(0).map((db) => db.close()));
});

const settingsOp = enqueue({
  entityId: "theme",
  entityType: "settings",
  opType: "update",
  payload: { key: "theme", fields: { value: "dark" } },
  version: 2,
  policy: "field-level-lww",
});

describe("PostgreSQL sync provider on PGlite (real Postgres engine)", () => {
  it("creates the schema and reports health on a live connection", async () => {
    const db = await createDatabase();
    const provider = createPostgresSyncProvider({ pool: pglitePool(db) });
    await ensurePostgresSyncSchema(pglitePool(db));
    await expect(provider.health()).resolves.toEqual({ ok: true, detail: "postgres reachable" });

    const tables = await db.query<{ table_name: string }>(
      "SELECT table_name FROM information_schema.tables WHERE table_schema='public' ORDER BY table_name",
    );
    expect(tables.rows.map((row) => row.table_name)).toEqual([
      "outbox_processed",
      "sync_documents",
    ]);
  }, 30_000);

  it("commits document + idempotency ledger, then acks a duplicate without rewriting", async () => {
    const db = await createDatabase();
    const pool = pglitePool(db);
    await ensurePostgresSyncSchema(pool);
    const provider = createPostgresSyncProvider({ pool });

    const first = await provider.push([settingsOp], "uid-1");
    expect(first).toEqual({ accepted: [settingsOp.id], rejected: [] });

    const stored = await db.query<{ data: Record<string, unknown>; version: number }>(
      "SELECT data, version FROM sync_documents WHERE uid=$1",
      ["uid-1"],
    );
    expect(stored.rows[0]?.data).toMatchObject({ value: "dark", version: 2 });
    expect(stored.rows[0]?.data.fieldVersions).toMatchObject({ value: 2 });
    expect(stored.rows[0]?.version).toBe(2);

    const ledger = await db.query("SELECT idempotency_key FROM outbox_processed WHERE uid=$1", [
      "uid-1",
    ]);
    expect(ledger.rows).toHaveLength(1);

    // A duplicate delivery is acknowledged but the stored document is untouched.
    await db.query("UPDATE sync_documents SET data=jsonb_set(data, '{value}', '\"light\"')");
    const duplicate = await provider.push([settingsOp], "uid-1");
    expect(duplicate.accepted).toEqual([settingsOp.id]);
    const after = await db.query<{ data: Record<string, unknown> }>(
      "SELECT data FROM sync_documents WHERE uid=$1",
      ["uid-1"],
    );
    expect(after.rows[0]?.data.value).toBe("light");
  }, 30_000);

  it("rolls back a rejected version conflict and keeps the ledger empty", async () => {
    const db = await createDatabase();
    const pool = pglitePool(db);
    await ensurePostgresSyncSchema(pool);
    const provider = createPostgresSyncProvider({ pool });

    const newer = enqueue({
      entityId: "n1",
      entityType: "note",
      opType: "update",
      payload: { title: "server" },
      version: 7,
      policy: "versioned-conflict",
    });
    await provider.push([newer], "uid-1");

    const stale = enqueue({
      entityId: "n1",
      entityType: "note",
      opType: "update",
      payload: { title: "stale" },
      version: 3,
      policy: "versioned-conflict",
    });
    const result = await provider.push([stale], "uid-1");
    expect(result.rejected).toHaveLength(1);
    expect(result.rejected[0]?.error).toContain("version conflict (local=3, server=7)");

    const document = await db.query<{ data: Record<string, unknown> }>(
      "SELECT data FROM sync_documents WHERE uid=$1 AND document_id='n1'",
      ["uid-1"],
    );
    expect(document.rows[0]?.data).toMatchObject({ title: "server", version: 7 });
    const ledger = await db.query("SELECT 1 FROM outbox_processed WHERE idempotency_key=$1", [
      stale.idempotencyKey,
    ]);
    expect(ledger.rows).toHaveLength(0);
  }, 30_000);

  it("enforces immutable submissions on a second write", async () => {
    const db = await createDatabase();
    const pool = pglitePool(db);
    await ensurePostgresSyncSchema(pool);
    const provider = createPostgresSyncProvider({ pool });

    const submission = enqueue({
      entityId: "s1",
      entityType: "submission",
      opType: "create",
      payload: { verdict: "AC" },
      version: 1,
      policy: "immutable",
    });
    await expect(provider.push([submission], "uid-1")).resolves.toEqual({
      accepted: [submission.id],
      rejected: [],
    });

    // Same document under a different idempotency key must still be rejected.
    const rewrite = { ...submission, idempotencyKey: "s1:2:update", version: 2 };
    const result = await provider.push([rewrite], "uid-1");
    expect(result.rejected[0]?.error).toContain("immutable submission");
  }, 30_000);

  it("pulls only rows newer than the requested cursor", async () => {
    const db = await createDatabase();
    const pool = pglitePool(db);
    await ensurePostgresSyncSchema(pool);
    const provider = createPostgresSyncProvider({ pool });

    const older = { ...settingsOp, createdAt: "2026-01-01T00:00:00.000Z" };
    const newer = {
      ...enqueue({
        entityId: "theme",
        entityType: "settings",
        opType: "update",
        payload: { key: "theme", fields: { value: "light" } },
        version: 3,
        policy: "field-level-lww",
      }),
      createdAt: "2026-02-01T00:00:00.000Z",
    };
    await provider.push([older, newer], "uid-1");

    const all = await provider.pull("uid-1", null);
    expect(all.changes).toHaveLength(1);

    const afterOlder = await provider.pull("uid-1", older.createdAt);
    expect(afterOlder.changes).toHaveLength(1);
    expect(afterOlder.changes[0]).toMatchObject({ value: "light", version: 3 });

    const future = await provider.pull("uid-1", "2099-01-01T00:00:00.000Z");
    expect(future.changes).toHaveLength(0);
  }, 30_000);
});
