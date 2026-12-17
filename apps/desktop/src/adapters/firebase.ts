import {
  createFirebaseAuthClient,
  createFirebaseCloudProvider,
  createHttpSyncProvider,
  drainOutbox,
  readFirebaseWebConfig,
  type AuthSession,
  type CloudSyncProvider,
  type OutboxStore,
} from "@platform/sync-engine";
import type { WikiArticle } from "@platform/knowledge";
import { platform } from "./platform";

const SESSION_KEY = "cp-learning:firebaseSession";
const ID_TOKEN_KEY = "cp-learning:firebaseIdToken";

export const FIREBASE_CONFIG = readFirebaseWebConfig({
  VITE_FIREBASE_API_KEY:
    import.meta.env.VITE_FIREBASE_MAIN_API_KEY || import.meta.env.VITE_FIREBASE_API_KEY,
  VITE_FIREBASE_AUTH_DOMAIN:
    import.meta.env.VITE_FIREBASE_MAIN_AUTH_DOMAIN || import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  VITE_FIREBASE_PROJECT_ID:
    import.meta.env.VITE_FIREBASE_MAIN_PROJECT_ID || import.meta.env.VITE_FIREBASE_PROJECT_ID,
  VITE_FIREBASE_STORAGE_BUCKET: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  VITE_FIREBASE_MESSAGING_SENDER_ID: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  VITE_FIREBASE_APP_ID: import.meta.env.VITE_FIREBASE_APP_ID,
});

export const FIREBASE_PROJECTS = {
  main: {
    role: "auth-and-user-state",
    projectId: String(
      import.meta.env.VITE_FIREBASE_MAIN_PROJECT_ID ||
        import.meta.env.VITE_FIREBASE_PROJECT_ID ||
        "cmsn-12345",
    ),
    configured: FIREBASE_CONFIG !== null,
  },
  content: {
    role: "wiki-curriculum-problems",
    projectId: String(import.meta.env.VITE_FIREBASE_CONTENT_PROJECT_ID || "recording-1f600"),
    databaseUrl: String(
      import.meta.env.VITE_FIREBASE_CONTENT_DATABASE_URL ||
        import.meta.env.VITE_FIREBASE_DATABASE_URL ||
        "",
    ).replace(/\/$/, ""),
    configured: Boolean(
      import.meta.env.VITE_FIREBASE_CONTENT_DATABASE_URL ||
      import.meta.env.VITE_FIREBASE_DATABASE_URL,
    ),
  },
  auxiliary: {
    role: "analytics-archive-logs",
    projectId: String(import.meta.env.VITE_FIREBASE_AUX_PROJECT_ID || "z10t1-1234"),
    configured: Boolean(
      import.meta.env.VITE_FIREBASE_AUX_API_KEY && import.meta.env.VITE_FIREBASE_AUX_PROJECT_ID,
    ),
  },
} as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function hasStringFields(value: unknown, fields: string[]): value is Record<string, unknown> {
  return isRecord(value) && fields.every((field) => typeof value[field] === "string");
}

function isWikiArticle(value: unknown): value is WikiArticle {
  if (!isRecord(value)) return false;
  const stringFields = [
    "id",
    "slug",
    "titleVi",
    "summaryVi",
    "categoryId",
    "theoryVi",
    "mathVi",
    "complexityVi",
    "correctnessVi",
    "edgeCasesVi",
    "commonMistakesVi",
    "optimizationsVi",
    "applicationsVi",
    "createdAt",
    "updatedAt",
    "authorVi",
    "provenanceVi",
  ];
  if (
    stringFields.some((field) => typeof value[field] !== "string") ||
    (value.track !== "cpp" && value.track !== "python") ||
    !["beginner", "intermediate", "advanced"].includes(String(value.difficulty)) ||
    (value.status !== "draft" && value.status !== "published") ||
    typeof value.version !== "number" ||
    !Number.isFinite(value.version) ||
    !isStringArray(value.tags) ||
    !isStringArray(value.prerequisites) ||
    !isStringArray(value.relatedArticleIds) ||
    !isStringArray(value.lessonIds) ||
    !isStringArray(value.problemIds) ||
    !Array.isArray(value.examples) ||
    !value.examples.every((item) =>
      hasStringFields(item, ["titleVi", "inputVi", "outputVi", "explanationVi"]),
    ) ||
    !Array.isArray(value.traces) ||
    !value.traces.every(
      (item) => hasStringFields(item, ["titleVi", "conclusionVi"]) && isStringArray(item.steps),
    ) ||
    !Array.isArray(value.visualizations) ||
    !value.visualizations.every((item) => hasStringFields(item, ["titleVi", "kind", "content"])) ||
    !Array.isArray(value.implementations) ||
    !value.implementations.every((item) =>
      hasStringFields(item, ["language", "titleVi", "code"]),
    ) ||
    !Array.isArray(value.references) ||
    !value.references.every((item) => hasStringFields(item, ["label", "url", "kind"])) ||
    (value.chapterVi !== undefined && typeof value.chapterVi !== "string") ||
    (value.chapterOrder !== undefined && typeof value.chapterOrder !== "number") ||
    (value.sourceMarkdown !== undefined && typeof value.sourceMarkdown !== "string")
  ) {
    return false;
  }
  return true;
}

/** Reads published and draft Wiki documents from the public, read-only content project. */
export async function fetchWikiArticles(): Promise<WikiArticle[] | null> {
  const databaseUrl = FIREBASE_PROJECTS.content.databaseUrl;
  if (!databaseUrl) return null;

  const response = await fetch(`${databaseUrl}/wikiArticles.json`);
  if (!response.ok) {
    throw new Error(`Không tải được Wiki từ Firebase Realtime Database (HTTP ${response.status}).`);
  }
  const data: unknown = await response.json();
  if (data === null) return [];
  if (!isRecord(data)) throw new Error("Firebase trả về danh sách Wiki không hợp lệ.");

  return Object.entries(data).map(([id, raw]) => {
    if (!isWikiArticle(raw) || raw.id !== id) {
      throw new Error(`Bài Wiki Firebase "${id}" không đúng cấu trúc.`);
    }
    return raw;
  });
}

const FUNCTIONS_BASE_URL = String(import.meta.env.VITE_FIREBASE_FUNCTIONS_BASE_URL ?? "").replace(
  /\/$/,
  "",
);

const SYNC_BASE_URL = String(import.meta.env.VITE_SYNC_BASE_URL ?? "").replace(/\/$/, "");

export interface FirebaseUiStatus {
  configured: boolean;
  functionsConfigured: boolean;
  selfHostedConfigured: boolean;
  signedIn: boolean;
  email: string | null;
  uid: string | null;
}

export function firebaseStatus(): FirebaseUiStatus {
  const session = storedSession();
  return {
    configured: FIREBASE_CONFIG !== null,
    functionsConfigured: FUNCTIONS_BASE_URL.length > 0,
    selfHostedConfigured: SYNC_BASE_URL.length > 0,
    signedIn: session !== null,
    email: session?.email ?? null,
    uid: session?.localId ?? null,
  };
}

function isSession(value: unknown): value is AuthSession {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<AuthSession>;
  return (
    typeof candidate.idToken === "string" &&
    typeof candidate.refreshToken === "string" &&
    typeof candidate.expiresAt === "string" &&
    typeof candidate.localId === "string" &&
    typeof candidate.email === "string"
  );
}

export function storedSession(): AuthSession | null {
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isSession(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function persistSession(session: AuthSession): void {
  if (!isSession(session)) throw new Error("Phiên Firebase không hợp lệ.");
  window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  // The remote judge adapter reads this token to send Authorization: Bearer ...
  window.localStorage.setItem(ID_TOKEN_KEY, session.idToken);
}

export function clearSession(): void {
  window.localStorage.removeItem(SESSION_KEY);
  window.localStorage.removeItem(ID_TOKEN_KEY);
}

function requireConfig() {
  if (!FIREBASE_CONFIG) {
    throw new Error(
      "Chưa cấu hình Firebase Web config. Điền VITE_FIREBASE_* trong .env rồi build lại ứng dụng.",
    );
  }
  return FIREBASE_CONFIG;
}

function authClient() {
  return createFirebaseAuthClient(requireConfig());
}

export async function signIn(email: string, password: string): Promise<AuthSession> {
  const session = await authClient().signIn(email, password);
  persistSession(session);
  return session;
}

export async function signUp(email: string, password: string): Promise<AuthSession> {
  const session = await authClient().signUp(email, password);
  persistSession(session);
  return session;
}

/** Refreshes an expired ID token before any cloud call. Never reads a service-role secret. */
export async function validSession(): Promise<AuthSession> {
  const session = storedSession();
  if (!session) throw new Error("Chưa đăng nhập Firebase. Vào tab Đồng bộ để đăng nhập.");
  if (Date.parse(session.expiresAt) > Date.now() + 60_000) return session;
  const refreshed = await authClient().refresh(session);
  persistSession(refreshed);
  return refreshed;
}

export async function currentIdToken(): Promise<string | null> {
  try {
    return (await validSession()).idToken;
  } catch {
    return null;
  }
}

export function cloudProvider(): CloudSyncProvider {
  if (SYNC_BASE_URL) {
    return createHttpSyncProvider({
      baseUrl: SYNC_BASE_URL,
      getSession: () => storedSession(),
    });
  }
  const config = requireConfig();
  if (!FUNCTIONS_BASE_URL) {
    throw new Error("Chưa cấu hình VITE_FIREBASE_FUNCTIONS_BASE_URL hoặc VITE_SYNC_BASE_URL.");
  }
  return createFirebaseCloudProvider({
    config,
    getSession: () => storedSession(),
    functionsBaseUrl: FUNCTIONS_BASE_URL,
  });
}

export function outboxStore(): OutboxStore {
  return {
    due: (now) => platform.dueOutbox(now),
    all: () => platform.allOutbox(),
    update: (operation) => platform.updateOutbox(operation),
    setSyncState: (key, value) => platform.setSyncState(key, value),
  };
}

export async function drainCloud() {
  const status = await platform.syncStatus();
  await validSession();
  return drainOutbox(outboxStore(), cloudProvider(), {
    now: new Date().toISOString(),
    online: navigator.onLine,
    deviceId: status.deviceId,
    lastSuccessfulSync: status.lastSuccessfulSync,
  });
}

export async function pullPreview(): Promise<unknown[]> {
  await validSession();
  const result = await cloudProvider().pull((await platform.syncStatus()).lastSuccessfulSync);
  return result.changes;
}

/** Full pull (no cursor) used by the conflict UI to show the live server document. */
export async function pullAll(): Promise<unknown[]> {
  await validSession();
  const result = await cloudProvider().pull(null);
  return result.changes;
}
