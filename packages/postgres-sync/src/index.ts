import type { OutboxOperation } from "@platform/shared-types";
import type { SyncHealthResult, SyncPullResult, SyncPushResult } from "@platform/sync-engine";

export { syncDocuments, outboxProcessed } from "./schema.ts";
export {
  createPostgresWikiStore,
  ensureWikiArticlesSchema,
  type WikiArticleRecord,
  type WikiContentStore,
} from "./wiki.ts";

export interface QueryResult {
  rows: Array<Record<string, unknown>>;
}

export interface SqlExecutor {
  query(text: string, params?: readonly unknown[]): Promise<QueryResult>;
}

export interface PoolClientLike extends SqlExecutor {
  release(): void;
}

export interface PoolLike extends SqlExecutor {
  connect(): Promise<PoolClientLike>;
}

const MAX_OPERATIONS = 500;
const COLLECTIONS: Record<OutboxOperation["entityType"], string> = {
  settings: "settings",
  note: "notes",
  project: "projects",
  progress: "progress",
  bookmark: "bookmarks",
  submission: "submissions",
};

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : {};
}

function collectionFor(type: OutboxOperation["entityType"], uid: string): string {
  return type === "submission" ? "submissions" : `users/${uid}/${COLLECTIONS[type]}`;
}

function documentId(op: OutboxOperation): string {
  return op.entityType === "progress" ? op.id : op.entityId;
}

function baseData(op: OutboxOperation, uid: string): Record<string, unknown> {
  return {
    ...op.payload,
    entityId: op.entityId,
    entityType: op.entityType,
    version: op.version,
    updatedAt: op.createdAt,
    ...(op.entityType === "submission" ? { uid } : {}),
    ...(op.entityType === "note" || op.entityType === "project"
      ? { deleted: op.opType === "delete" }
      : {}),
  };
}

export interface DocumentSnapshot {
  data: Record<string, unknown>;
}

/** Shared policy engine. Mirrors the Cloud Function so both backends resolve conflicts identically. */
export function buildDocument(
  op: OutboxOperation,
  uid: string,
  existing: DocumentSnapshot | null,
): { collection: string; documentId: string; data: Record<string, unknown> } {
  if (op.entityType === "submission" && existing) {
    throw new Error("immutable submission already exists");
  }
  if (op.entityType === "note" || op.entityType === "project") {
    const remoteVersion = Number(existing?.data.version ?? 0);
    if (remoteVersion >= op.version) {
      throw new Error(`version conflict (local=${op.version}, server=${remoteVersion})`);
    }
  }
  if (op.policy === "server-authoritative") {
    throw new Error("curriculum is server-authoritative; client writes are rejected");
  }

  // Firestore uses set(..., { merge: true }); keep the same semantics here.
  let data = { ...asRecord(existing?.data), ...baseData(op, uid) };
  if (op.policy === "field-level-lww") {
    const remoteVersions = asRecord(existing?.data.fieldVersions);
    const fields = asRecord(op.payload.fields ?? op.payload);
    const nextVersions: Record<string, unknown> = { ...remoteVersions };
    for (const [field] of Object.entries(fields)) {
      if (field === "fields" || field === "fieldVersions") continue;
      if (Number(remoteVersions[field] ?? 0) <= op.version) nextVersions[field] = op.version;
    }
    data = { ...data, ...fields, fieldVersions: nextVersions };
  }
  return {
    collection: collectionFor(op.entityType, uid),
    documentId: documentId(op),
    data,
  };
}

export async function ensurePostgresSyncSchema(executor: SqlExecutor): Promise<void> {
  await executor.query(`
    CREATE TABLE IF NOT EXISTS sync_documents (
      uid text NOT NULL,
      collection text NOT NULL,
      document_id text NOT NULL,
      data jsonb NOT NULL,
      version integer NOT NULL DEFAULT 1,
      updated_at timestamptz NOT NULL,
      PRIMARY KEY (uid, collection, document_id)
    )
  `);
  await executor.query(`
    CREATE TABLE IF NOT EXISTS outbox_processed (
      uid text NOT NULL,
      idempotency_key text NOT NULL,
      operation_id text NOT NULL,
      applied_at timestamptz NOT NULL DEFAULT now(),
      PRIMARY KEY (uid, idempotency_key)
    )
  `);
}

export interface PostgresSyncOptions {
  pool: PoolLike;
  fetchImpl?: typeof fetch;
}

export function createPostgresSyncProvider(options: PostgresSyncOptions) {
  const { pool } = options;

  return {
    kind: "postgres" as const,
    async push(operations: readonly OutboxOperation[], uid: string): Promise<SyncPushResult> {
      const accepted: string[] = [];
      const rejected: Array<{ id: string; error: string }> = [];
      for (const op of operations.slice(0, MAX_OPERATIONS)) {
        const id = typeof op.id === "string" ? op.id : "unknown";
        if (
          typeof op.id !== "string" ||
          typeof op.entityId !== "string" ||
          typeof op.idempotencyKey !== "string" ||
          typeof op.version !== "number"
        ) {
          rejected.push({ id, error: "Malformed operation" });
          continue;
        }
        const client = await pool.connect();
        try {
          await client.query("BEGIN");
          const [existing, processed] = await Promise.all([
            client.query(
              "SELECT data FROM sync_documents WHERE uid=$1 AND collection=$2 AND document_id=$3",
              [uid, collectionFor(op.entityType, uid), documentId(op)],
            ),
            client.query("SELECT 1 FROM outbox_processed WHERE uid=$1 AND idempotency_key=$2", [
              uid,
              op.idempotencyKey,
            ]),
          ]);
          if (processed.rows.length > 0) {
            await client.query("COMMIT");
            accepted.push(id);
            continue;
          }
          const document = buildDocument(
            op,
            uid,
            existing.rows[0] ? { data: asRecord(existing.rows[0].data) } : null,
          );
          await client.query(
            `INSERT INTO sync_documents (uid, collection, document_id, data, version, updated_at)
             VALUES ($1, $2, $3, $4::jsonb, $5, $6)
             ON CONFLICT (uid, collection, document_id)
             DO UPDATE SET data=EXCLUDED.data, version=EXCLUDED.version, updated_at=EXCLUDED.updated_at`,
            [
              uid,
              document.collection,
              document.documentId,
              JSON.stringify(document.data),
              op.version,
              op.createdAt,
            ],
          );
          await client.query(
            `INSERT INTO outbox_processed (uid, idempotency_key, operation_id, applied_at)
             VALUES ($1, $2, $3, $4)
             ON CONFLICT DO NOTHING`,
            [uid, op.idempotencyKey, op.id, op.createdAt],
          );
          await client.query("COMMIT");
          accepted.push(id);
        } catch (error) {
          await client.query("ROLLBACK").catch(() => undefined);
          rejected.push({
            id,
            error: error instanceof Error ? error.message : "unknown server error",
          });
        } finally {
          client.release();
        }
      }
      return { accepted, rejected };
    },
    async pull(uid: string, since: string | null): Promise<SyncPullResult> {
      const filter = since ? "AND updated_at > $2::timestamptz" : "";
      const params = since ? [uid, since] : [uid];
      const result = await pool.query(
        `SELECT collection, document_id, data, updated_at FROM sync_documents
         WHERE uid=$1 ${filter} ORDER BY updated_at`,
        params,
      );
      const changes = result.rows.map((row) => ({
        collection: row.collection,
        documentId: row.document_id,
        ...asRecord(row.data),
        updatedAt: row.updated_at,
      }));
      return { changes, serverTime: new Date().toISOString() };
    },
    async health(): Promise<SyncHealthResult> {
      try {
        await pool.query("SELECT 1");
        return { ok: true, detail: "postgres reachable" };
      } catch (error) {
        return { ok: false, detail: error instanceof Error ? error.message : "postgres error" };
      }
    },
  };
}
