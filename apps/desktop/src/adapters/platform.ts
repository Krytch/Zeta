import { invoke } from "@tauri-apps/api/core";
import { COMPILER_PROFILES } from "@platform/config";
import { normalizeVietnamese } from "@platform/core";
import { CURRICULUM } from "@platform/curriculum";
import type {
  CompilerProfile,
  ExecuteRequest,
  ExecuteResult,
  Note,
  OutboxOperation,
  ProgressEvent,
  Project,
  Submission,
  SyncSnapshot,
  TestCase,
  ToolchainInfo,
} from "@platform/shared-types";

export interface StorageInfo {
  mode: "installed" | "portable" | "browser-preview";
  dataDir: string;
  database: string;
  portable: boolean;
}

export interface SyncPayload extends SyncSnapshot {
  pending: number;
  conflict: number;
  failed: number;
  cloudProvider: string;
}

export interface SearchResults {
  lessons: string[];
  notes: Note[];
}

export interface SubmissionRecord extends Submission {
  stdout: string;
  stderr: string;
  exitCode: number | null;
  durationMs: number;
}

/** Platform-specific boundary. Business logic never imports Tauri directly. */
export interface PlatformAdapter {
  readonly kind: "desktop" | "web";
  storageInfo(): Promise<StorageInfo>;
  toolchains(configuredPaths: string[]): Promise<ToolchainInfo[]>;
  profiles(): Promise<CompilerProfile[]>;
  getSetting(key: string): Promise<string | null>;
  setSetting(key: string, value: string): Promise<number>;
  projects(): Promise<Project[]>;
  saveProject(project: Project): Promise<number>;
  notes(): Promise<Note[]>;
  createNote(note: Pick<Note, "id" | "entityId" | "title" | "body">): Promise<number>;
  updateNote(note: Pick<Note, "id" | "title" | "body">): Promise<number>;
  search(query: string): Promise<SearchResults>;
  seedCurriculum(lessons: readonly unknown[], edges: readonly unknown[]): Promise<number>;
  testCollections(): Promise<Array<{ id: string; name: string; cases: TestCase[] }>>;
  saveTestCollection(id: string, name: string, cases: TestCase[]): Promise<void>;
  progress(entityId: string): Promise<ProgressEvent[]>;
  allProgress(): Promise<ProgressEvent[]>;
  recordProgress(event: ProgressEvent): Promise<void>;
  syncStatus(): Promise<SyncPayload>;
  dueOutbox(now: string): Promise<OutboxOperation[]>;
  allOutbox(): Promise<OutboxOperation[]>;
  updateOutbox(operation: OutboxOperation): Promise<void>;
  replaceOutbox(operation: OutboxOperation): Promise<void>;
  removeOutbox(id: string): Promise<void>;
  setSyncState(key: string, value: string): Promise<void>;
  saveSubmission(submission: SubmissionRecord): Promise<void>;
  execute(request: ExecuteRequest): Promise<ExecuteResult>;
  cancel(executionId: string): Promise<boolean>;
  backup(path: string): Promise<void>;
  openExternal(url: string): Promise<void>;
}

function unsupported(feature: string): never {
  throw new Error(
    `${feature} cần bản desktop, backend hoặc localStorage. Bản web chỉ có giáo trình bundled.`,
  );
}

const desktop: PlatformAdapter = {
  kind: "desktop",
  storageInfo: () => invoke<StorageInfo>("storage_info"),
  toolchains: (configuredPaths) =>
    invoke<ToolchainInfo[]>("detect_toolchains", { configuredPaths }),
  profiles: () => invoke<CompilerProfile[]>("compiler_profiles"),
  getSetting: (key) => invoke<string | null>("get_setting", { key }),
  setSetting: (key, value) => invoke<number>("set_setting", { key, value }),
  projects: () => invoke<Project[]>("list_projects"),
  saveProject: (project) =>
    invoke<number>("save_project", {
      id: project.id,
      name: project.name,
      filesJson: JSON.stringify(project.files),
      activeFile: project.activeFile,
      profileId: project.profileId,
    }),
  notes: () => invoke<Note[]>("list_notes"),
  createNote: (note) =>
    invoke<number>("create_note", {
      id: note.id,
      entityId: note.entityId,
      title: note.title,
      body: note.body,
    }),
  updateNote: (note) =>
    invoke<number>("update_note", { id: note.id, title: note.title, body: note.body }),
  search: async (query) => {
    const [lessons, notes] = await Promise.all([
      invoke<string[]>("search_curriculum", { query }),
      invoke<Note[]>("search_notes", { query }),
    ]);
    return { lessons, notes };
  },
  seedCurriculum: (lessons, edges) => invoke<number>("seed_curriculum", { lessons, edges }),
  testCollections: () =>
    invoke<Array<{ id: string; name: string; cases: TestCase[] }>>("list_test_collections"),
  saveTestCollection: (id, name, cases) =>
    invoke<void>("save_test_collection", { id, name, casesJson: JSON.stringify(cases) }),
  progress: (entityId) => invoke<ProgressEvent[]>("progress_events", { entityId }),
  allProgress: () => invoke<ProgressEvent[]>("all_progress_events"),
  recordProgress: (event) =>
    invoke<void>("add_progress_event", {
      id: event.id,
      entityId: event.entityId,
      eventType: event.eventType,
      payloadJson: JSON.stringify(event.payload),
    }),
  syncStatus: () => invoke<SyncPayload>("sync_status"),
  dueOutbox: (now) => invoke<OutboxOperation[]>("due_outbox", { now }),
  allOutbox: () => invoke<OutboxOperation[]>("all_outbox"),
  updateOutbox: (operation) =>
    invoke<void>("update_outbox", {
      id: operation.id,
      status: operation.status,
      lastError: operation.lastError,
      retryCount: operation.retryCount,
      nextAttemptAt: operation.nextAttemptAt,
    }),
  replaceOutbox: (operation) =>
    invoke<void>("replace_outbox", {
      id: operation.id,
      payloadJson: JSON.stringify(operation.payload),
      policy: operation.policy,
      idempotencyKey: operation.idempotencyKey,
      version: operation.version,
      status: operation.status,
      lastError: operation.lastError,
      retryCount: operation.retryCount,
      nextAttemptAt: operation.nextAttemptAt,
    }),
  removeOutbox: (id) => invoke<void>("remove_outbox", { id }),
  setSyncState: (key, value) => invoke<void>("set_sync_state", { key, value }),
  saveSubmission: (submission) =>
    invoke<void>("save_submission", {
      id: submission.id,
      problemId: submission.problemId,
      source: submission.source,
      verdict: submission.verdict,
      environment: submission.environment,
      stdout: submission.stdout,
      stderr: submission.stderr,
      exitCode: submission.exitCode,
      durationMs: submission.durationMs,
    }),
  execute: (request) => invoke<ExecuteResult>("execute_code", { request }),
  cancel: (executionId) => invoke<boolean>("cancel_execution", { executionId }),
  backup: (path) => invoke<void>("backup_database", { path }),
  openExternal: (url) => invoke<void>("open_external_url", { url }),
};

const STORAGE_PREFIX = "cp-learning:";

function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${key}`);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocal<T>(key: string, value: T): void {
  window.localStorage.setItem(`${STORAGE_PREFIX}${key}`, JSON.stringify(value));
}

function nextVersion(key: string): number {
  const current = readLocal<number>(key, 0);
  const next = current + 1;
  writeLocal(key, next);
  return next;
}

const API_BASE = String(import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/$/, "");

function localOutboxStore() {
  return {
    all(): OutboxOperation[] {
      return readLocal<OutboxOperation[]>("outbox", []);
    },
    save(rows: OutboxOperation[]): void {
      writeLocal("outbox", rows);
    },
  };
}

function enqueueLocal(input: {
  entityId: string;
  entityType: OutboxOperation["entityType"];
  opType: OutboxOperation["opType"];
  payload: Record<string, unknown>;
  policy: OutboxOperation["policy"];
  version: number;
}): OutboxOperation {
  const operation: OutboxOperation = {
    id: `op_${input.entityId}_${input.version}_${Date.now()}_${Math.random()
      .toString(36)
      .slice(2, 7)}`,
    entityId: input.entityId,
    entityType: input.entityType,
    opType: input.opType,
    payload: input.payload,
    policy: input.policy,
    idempotencyKey: `${input.entityId}:${input.version}:${input.opType}`,
    version: input.version,
    createdAt: new Date().toISOString(),
    retryCount: 0,
    status: "pending",
    lastError: null,
    nextAttemptAt: null,
  };
  const store = localOutboxStore();
  store.save([...store.all(), operation]);
  return operation;
}

function localSyncStatus(): SyncPayload {
  const rows = localOutboxStore().all();
  const pending = rows.filter((row) => row.status === "pending").length;
  const conflict = rows.filter((row) => row.status === "conflict").length;
  const failed = rows.filter((row) => row.status === "failed").length;
  const status =
    conflict > 0 ? "conflict" : failed > 0 ? "failed" : pending > 0 ? "pending" : "synced";
  return {
    deviceId: readLocal<string>("deviceId", "browser-device"),
    lastSuccessfulSync: readLocal<string | null>("lastSuccessfulSync", null),
    status,
    pendingCount: pending,
    conflictCount: conflict,
    failedCount: failed,
    pending,
    conflict,
    failed,
    cloudProvider: API_BASE ? `remote judge at ${API_BASE}` : "localStorage preview",
  };
}

const web: PlatformAdapter = {
  kind: "web",
  storageInfo: async () => ({
    mode: "browser-preview",
    dataDir: "localStorage",
    database: "browser localStorage",
    portable: false,
  }),
  toolchains: async () => [],
  profiles: async () => [...COMPILER_PROFILES],
  getSetting: async (key) => readLocal<string | null>(`setting:${key}`, null),
  setSetting: async (key, value) => {
    writeLocal(`setting:${key}`, value);
    const version = nextVersion(`setting-version:${key}`);
    enqueueLocal({
      entityId: key,
      entityType: "settings",
      opType: "update",
      payload: { key, fields: { value } },
      policy: "field-level-lww",
      version,
    });
    return version;
  },
  projects: async () => readLocal<Project[]>("projects", []),
  saveProject: async (project) => {
    const version = nextVersion(`project-version:${project.id}`);
    const rows = readLocal<Project[]>("projects", []);
    const next: Project = { ...project, version, syncStatus: "pending" };
    writeLocal(
      "projects",
      rows.some((row) => row.id === project.id)
        ? rows.map((row) => (row.id === project.id ? next : row))
        : [next, ...rows],
    );
    enqueueLocal({
      entityId: project.id,
      entityType: "project",
      opType: "update",
      payload: { name: project.name, version, files: project.files ?? [] },
      policy: "versioned-conflict",
      version,
    });
    return version;
  },
  notes: async () => readLocal<Note[]>("notes", []),
  createNote: async (note) => {
    const rows = readLocal<Note[]>("notes", []);
    const next: Note = {
      ...note,
      version: 1,
      updatedAt: new Date().toISOString(),
      deleted: false,
      syncStatus: "pending",
    };
    writeLocal("notes", [next, ...rows]);
    enqueueLocal({
      entityId: note.id,
      entityType: "note",
      opType: "create",
      payload: { ...next },
      policy: "versioned-conflict",
      version: 1,
    });
    return 1;
  },
  updateNote: async (note) => {
    const rows = readLocal<Note[]>("notes", []);
    const target = rows.find((row) => row.id === note.id);
    if (!target) unsupported("Cập nhật ghi chú");
    const version = target.version + 1;
    const next: Note = {
      ...target,
      ...note,
      version,
      updatedAt: new Date().toISOString(),
      syncStatus: "pending",
    };
    writeLocal(
      "notes",
      rows.map((row) => (row.id === note.id ? next : row)),
    );
    enqueueLocal({
      entityId: note.id,
      entityType: "note",
      opType: "update",
      payload: { ...next },
      policy: "versioned-conflict",
      version,
    });
    return version;
  },
  search: async (query) => {
    const needle = normalizeVietnamese(query);
    const lessons = needle
      ? CURRICULUM.lessons
          .filter((lesson) =>
            normalizeVietnamese(`${lesson.titleVi} ${lesson.titleEn} ${lesson.summaryVi}`).includes(
              needle,
            ),
          )
          .map((lesson) => lesson.id)
      : CURRICULUM.lessons.map((lesson) => lesson.id);
    const notes = readLocal<Note[]>("notes", []).filter((note) =>
      normalizeVietnamese(`${note.title} ${note.body}`).includes(needle),
    );
    return { lessons, notes };
  },
  seedCurriculum: async () => 0,
  testCollections: async () =>
    readLocal<Array<{ id: string; name: string; cases: TestCase[] }>>("testCollections", []),
  saveTestCollection: async (id, name, cases) => {
    const rows = readLocal<Array<{ id: string; name: string; cases: TestCase[] }>>(
      "testCollections",
      [],
    );
    const next = { id, name, cases };
    writeLocal(
      "testCollections",
      rows.some((row) => row.id === id)
        ? rows.map((row) => (row.id === id ? next : row))
        : [next, ...rows],
    );
  },
  progress: async (entityId) =>
    readLocal<ProgressEvent[]>("progress", []).filter((event) => event.entityId === entityId),
  allProgress: async () => readLocal<ProgressEvent[]>("progress", []),
  recordProgress: async (event) => {
    const rows = readLocal<ProgressEvent[]>("progress", []);
    if (rows.some((row) => row.id === event.id)) return;
    writeLocal("progress", [event, ...rows]);
    enqueueLocal({
      entityId: event.id,
      entityType: "progress",
      opType: "create",
      payload: { ...event },
      policy: "merge-progress-events",
      version: 1,
    });
  },
  syncStatus: async () => localSyncStatus(),
  dueOutbox: async (now) =>
    localOutboxStore()
      .all()
      .filter(
        (op) => op.status === "pending" && Date.parse(op.nextAttemptAt ?? now) <= Date.parse(now),
      ),
  allOutbox: async () => localOutboxStore().all(),
  updateOutbox: async (operation) => {
    const outbox = localOutboxStore();
    outbox.save(outbox.all().map((row) => (row.id === operation.id ? operation : row)));
  },
  replaceOutbox: async (operation) => {
    const outbox = localOutboxStore();
    outbox.save(outbox.all().map((row) => (row.id === operation.id ? operation : row)));
  },
  removeOutbox: async (id) => {
    const outbox = localOutboxStore();
    outbox.save(outbox.all().filter((row) => row.id !== id));
  },
  setSyncState: async (key, value) => writeLocal(`sync:${key}`, value),
  saveSubmission: async (submission) => {
    const rows = readLocal<SubmissionRecord[]>("submissions", []);
    writeLocal("submissions", [submission, ...rows]);
    enqueueLocal({
      entityId: submission.id,
      entityType: "submission",
      opType: "create",
      payload: { ...submission },
      policy: "immutable",
      version: 1,
    });
  },
  execute: async (request) => {
    if (!API_BASE) unsupported("Biên dịch từ browser");
    // Dynamic import avoids a static cycle with firebase.ts, which imports this adapter.
    const { currentIdToken } = await import("./firebase");
    const idToken = await currentIdToken();
    const response = await fetch(`${API_BASE}/api/execute`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(idToken ? { Authorization: `Bearer ${idToken}` } : {}),
      },
      body: JSON.stringify(request),
    });
    if (!response.ok) throw new Error(`Remote judge HTTP ${response.status}`);
    return (await response.json()) as ExecuteResult;
  },
  cancel: async () => false,
  backup: async () => unsupported("Sao lưu SQLite từ browser"),
  openExternal: async (url) => {
    window.open(url, "_blank", "noopener,noreferrer");
  },
};

export const platform: PlatformAdapter =
  typeof window !== "undefined" && "__TAURI_INTERNALS__" in window ? desktop : web;
