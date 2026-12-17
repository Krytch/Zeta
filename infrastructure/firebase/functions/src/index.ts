import { onRequest } from "firebase-functions/v2/https";
import { initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { FieldValue, getFirestore, type DocumentData } from "firebase-admin/firestore";

initializeApp();

type EntityType = "settings" | "note" | "project" | "progress" | "bookmark" | "submission";
type Policy =
  | "field-level-lww"
  | "versioned-conflict"
  | "merge-progress-events"
  | "immutable"
  | "server-authoritative";

interface IncomingOperation {
  id: string;
  entityId: string;
  entityType: EntityType;
  opType: "create" | "update" | "delete";
  payload: Record<string, unknown>;
  policy: Policy;
  idempotencyKey: string;
  version: number;
  createdAt: string;
}

interface Rejection {
  id: string;
  error: string;
}

function collectionFor(type: EntityType, uid: string): string {
  switch (type) {
    case "settings":
      return `users/${uid}/settings`;
    case "note":
      return `users/${uid}/notes`;
    case "project":
      return `users/${uid}/projects`;
    case "progress":
      return `users/${uid}/progress`;
    case "bookmark":
      return `users/${uid}/bookmarks`;
    case "submission":
      return "submissions";
  }
}

function documentId(op: IncomingOperation): string {
  return op.entityType === "progress" ? op.id : op.entityId;
}

function baseData(op: IncomingOperation, uid: string): DocumentData {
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

/**
 * All local writes arrive here with an ID token. Idempotency and conflict policy are
 * applied in one Firestore transaction; a duplicate key is an ack, never a second write.
 */
export const syncOutbox = onRequest(async (req, res) => {
  res.set("Access-Control-Allow-Origin", "*");
  res.set("Access-Control-Allow-Headers", "Authorization, Content-Type");
  res.set("Access-Control-Allow-Methods", "POST, OPTIONS");
  if (req.method === "OPTIONS") {
    res.status(204).send();
    return;
  }
  if (req.method !== "POST") {
    res.status(405).json({ error: "POST required" });
    return;
  }

  const authorization = req.header("authorization") ?? "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
  if (!token) {
    res.status(401).json({ error: "Missing Firebase ID token" });
    return;
  }

  let uid: string;
  try {
    const decoded = await getAuth().verifyIdToken(token);
    uid = decoded.uid;
  } catch {
    res.status(401).json({ error: "Invalid Firebase ID token" });
    return;
  }

  const body = req.body as { operations?: IncomingOperation[]; uid?: string } | undefined;
  const operations = body?.operations ?? [];
  if (body?.uid && body.uid !== uid) {
    res.status(403).json({ error: "UID mismatch" });
    return;
  }
  if (!Array.isArray(operations) || operations.length === 0) {
    res.status(200).json({ accepted: [], rejected: [] });
    return;
  }

  const accepted: string[] = [];
  const rejected: Rejection[] = [];
  const db = getFirestore();

  for (const op of operations.slice(0, 500)) {
    try {
      if (!op.id || !op.entityId || !op.idempotencyKey || typeof op.version !== "number") {
        throw new Error("Malformed operation");
      }
      const ledgerId = `${uid}:${op.idempotencyKey}`.replace(/[^\w.-]/g, "_");
      const docRef = db.doc(`${collectionFor(op.entityType, uid)}/${documentId(op)}`);
      const ledgerRef = db.doc(`outboxProcessed/${ledgerId}`);

      await db.runTransaction(async (tx) => {
        const [existing, processed] = await Promise.all([tx.get(docRef), tx.get(ledgerRef)]);
        if (processed.exists) return; // duplicate delivery: already applied

        if (op.entityType === "submission" && existing.exists) {
          throw new Error("immutable submission already exists");
        }
        if (op.entityType === "note" || op.entityType === "project") {
          if (existing.exists) {
            const remoteVersion = Number(existing.get("version") ?? 0);
            if (remoteVersion >= op.version) {
              throw new Error(`version conflict (local=${op.version}, server=${remoteVersion})`);
            }
          }
        }
        if (op.policy === "server-authoritative") {
          throw new Error("curriculum is server-authoritative; client writes are rejected");
        }
        if (op.policy === "field-level-lww") {
          const remoteVersions = existing.exists
            ? ((existing.get("fieldVersions") ?? {}) as Record<string, number>)
            : {};
          const fields = (op.payload.fields ?? op.payload) as Record<string, unknown>;
          const nextVersions = { ...remoteVersions };
          for (const [field] of Object.entries(fields)) {
            if (field === "fields" || field === "fieldVersions") continue;
            if ((remoteVersions[field] ?? 0) <= op.version) nextVersions[field] = op.version;
          }
          tx.set(
            docRef,
            { ...baseData(op, uid), ...fields, fieldVersions: nextVersions },
            { merge: true },
          );
        } else {
          tx.set(docRef, baseData(op, uid), { merge: true });
        }
        tx.set(ledgerRef, {
          uid,
          operationId: op.id,
          idempotencyKey: op.idempotencyKey,
          appliedAt: FieldValue.serverTimestamp(),
        });
      });
      accepted.push(op.id);
    } catch (error) {
      rejected.push({
        id: op.id,
        error: error instanceof Error ? error.message : "unknown server error",
      });
    }
  }

  res.status(200).json({ accepted, rejected });
});
