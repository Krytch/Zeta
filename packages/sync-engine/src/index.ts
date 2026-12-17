import { newId, nowIso } from "@platform/core";
import type { EntityId, OutboxOperation, SyncSnapshot, SyncStatus } from "@platform/shared-types";

export {
  createFirebaseAuthClient,
  createFirebaseCloudProvider,
  drainOutbox,
  type AuthSession,
  type FirebaseAuthClient,
  type FirebaseSyncOptions,
  type OutboxStore,
} from "./firebase.ts";
export { createHttpSyncProvider, type HttpSyncOptions } from "./http.ts";

export const MAX_RETRIES = 5;
export const BASE_RETRY_MS = 2_000;
export const MAX_RETRY_MS = 5 * 60_000;

export interface FirebaseWebConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  measurementId?: string;
}

export interface SyncPushResult {
  accepted: readonly string[];
  rejected: Array<{ id: string; error: string }>;
}

export interface SyncPullResult {
  changes: unknown[];
  serverTime: string;
}

export interface SyncHealthResult {
  ok: boolean;
  detail: string;
}

export interface CloudSyncProvider {
  readonly kind: "firebase" | "postgres" | "http";
  push(operations: readonly OutboxOperation[]): Promise<SyncPushResult>;
  pull(since: string | null): Promise<SyncPullResult>;
  health(): Promise<SyncHealthResult>;
}

/** Server-side contract shared by the Firebase Function and self-hosted adapters. */
export interface SyncStore {
  push(operations: readonly OutboxOperation[], uid: string): Promise<SyncPushResult>;
  pull(uid: string, since: string | null): Promise<SyncPullResult>;
  health(): Promise<SyncHealthResult>;
}

/** Config values are public web identifiers; never accept service-role credentials here. */
export function readFirebaseWebConfig(
  env: Record<string, string | undefined>,
): FirebaseWebConfig | null {
  const required = [
    "VITE_FIREBASE_API_KEY",
    "VITE_FIREBASE_AUTH_DOMAIN",
    "VITE_FIREBASE_PROJECT_ID",
    "VITE_FIREBASE_STORAGE_BUCKET",
    "VITE_FIREBASE_MESSAGING_SENDER_ID",
    "VITE_FIREBASE_APP_ID",
  ] as const;
  if (required.some((key) => !env[key])) return null;
  return {
    apiKey: env.VITE_FIREBASE_API_KEY!,
    authDomain: env.VITE_FIREBASE_AUTH_DOMAIN!,
    projectId: env.VITE_FIREBASE_PROJECT_ID!,
    storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET!,
    messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID!,
    appId: env.VITE_FIREBASE_APP_ID!,
    ...(env.VITE_FIREBASE_MEASUREMENT_ID
      ? { measurementId: env.VITE_FIREBASE_MEASUREMENT_ID }
      : {}),
  };
}

export function nextRetryDelay(attempt: number): number {
  return Math.min(BASE_RETRY_MS * 2 ** Math.max(0, attempt - 1), MAX_RETRY_MS);
}

export function markFailed(
  operation: OutboxOperation,
  error: string,
  now: string = nowIso(),
): OutboxOperation {
  const attempt = operation.retryCount + 1;
  return {
    ...operation,
    retryCount: attempt,
    status: attempt >= MAX_RETRIES ? "failed" : "pending",
    lastError: error,
    nextAttemptAt: new Date(Date.parse(now) + nextRetryDelay(attempt)).toISOString(),
  };
}

export function dueOperations(
  operations: readonly OutboxOperation[],
  now: string = nowIso(),
): OutboxOperation[] {
  return operations.filter(
    (op) =>
      op.status === "pending" &&
      op.retryCount < MAX_RETRIES &&
      (!op.nextAttemptAt || Date.parse(op.nextAttemptAt) <= Date.parse(now)),
  );
}

export function syncSnapshot(
  operations: readonly OutboxOperation[],
  online: boolean,
  deviceId: string,
  lastSuccessfulSync: string | null,
): SyncSnapshot {
  const pendingCount = operations.filter((op) => op.status === "pending").length;
  const conflictCount = operations.filter((op) => op.status === "conflict").length;
  const failedCount = operations.filter((op) => op.status === "failed").length;
  let status: SyncStatus;
  if (conflictCount > 0) status = "conflict";
  else if (failedCount > 0) status = "failed";
  else if (!online) status = "offline";
  else if (pendingCount > 0) status = "pending";
  else status = "synced";
  return { deviceId, lastSuccessfulSync, status, pendingCount, conflictCount, failedCount };
}

/** Every local mutation that needs cloud sync goes through this factory. */
export function enqueue(
  input: Pick<
    OutboxOperation,
    "entityId" | "entityType" | "opType" | "payload" | "version" | "policy"
  >,
): OutboxOperation {
  return {
    id: newId("op"),
    idempotencyKey: `${input.entityId}:${input.version}:${input.opType}`,
    createdAt: nowIso(),
    retryCount: 0,
    status: "pending",
    lastError: null,
    nextAttemptAt: null,
    ...input,
  };
}

export function entityKey(entity: EntityId, version: number, opType: string): string {
  return `${entity}:${version}:${opType}`;
}

export interface ConflictVersions {
  local: number | null;
  server: number | null;
}

/** Reads the stable server error text; unknown conflict messages keep both versions hidden. */
export function parseConflictVersions(message: string | null): ConflictVersions {
  const match = /version conflict \(local=(\d+), server=(\d+)\)/.exec(message ?? "");
  if (!match) return { local: null, server: null };
  return { local: Number(match[1]), server: Number(match[2]) };
}

const COLLECTION_NAMES: Record<OutboxOperation["entityType"], string> = {
  settings: "settings",
  note: "notes",
  project: "projects",
  progress: "progress",
  bookmark: "bookmarks",
  submission: "submissions",
};

export interface RemoteDocumentRef {
  collection: string;
  documentId: string;
}

/**
 * Mirrors the server-side collection/document mapping so the conflict UI can locate
 * the exact remote document without duplicating the policy engine.
 */
export function remoteDocumentRef(
  operation: Pick<OutboxOperation, "id" | "entityType" | "entityId">,
  uid: string,
): RemoteDocumentRef {
  return {
    collection:
      operation.entityType === "submission"
        ? "submissions"
        : `users/${uid}/${COLLECTION_NAMES[operation.entityType]}`,
    documentId: operation.entityType === "progress" ? operation.id : operation.entityId,
  };
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : {};
}

/** Finds the pull result that corresponds to a conflict, or null when it is not present. */
export function findRemoteChange(
  changes: readonly unknown[],
  ref: RemoteDocumentRef,
): Record<string, unknown> | null {
  for (const change of changes) {
    const record = asRecord(change);
    if (record.collection === ref.collection && record.documentId === ref.documentId) return record;
  }
  return null;
}

export interface FieldDiff {
  field: string;
  local: unknown;
  server: unknown;
  same: boolean;
}

const REMOTE_METADATA = new Set(["collection", "documentId", "updatedAt", "fieldVersions"]);

/**
 * Field-level comparison for the manual conflict flow. Returns every field that exists on
 * either side so the user can see exactly what would be overwritten before choosing.
 */
export function diffAgainstServer(
  payload: Record<string, unknown>,
  remote: Record<string, unknown> | null,
): FieldDiff[] {
  const nested = asRecord(payload.fields);
  const local: Record<string, unknown> = { ...payload, ...nested };
  delete local.fields;
  const server: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(remote ?? {})) {
    if (!REMOTE_METADATA.has(key)) server[key] = value;
  }
  const fields = new Set([...Object.keys(local), ...Object.keys(server)]);
  return [...fields].sort().map((field) => {
    const localValue = local[field] ?? null;
    const serverValue = server[field] ?? null;
    return {
      field,
      local: localValue,
      server: serverValue,
      same: JSON.stringify(localValue) === JSON.stringify(serverValue),
    };
  });
}
