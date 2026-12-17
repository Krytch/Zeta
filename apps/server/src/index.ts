import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { randomUUID } from "node:crypto";
import { buildTutorMessages, type TutorRequest } from "@platform/ai-tutor";
import { CURRICULUM } from "@platform/curriculum";
import { BUILTIN_PROBLEMS } from "@platform/problems";
import {
  createPostgresSyncProvider,
  createPostgresWikiStore,
  type PoolLike,
  type WikiArticleRecord,
  type WikiContentStore,
} from "@platform/postgres-sync";
import type { ExecuteRequest, OutboxOperation } from "@platform/shared-types";
import type { SyncStore } from "@platform/sync-engine";
import { Pool } from "pg";
import { FirebaseTokenVerifier } from "./auth.ts";
import { providerFromEnv, type AiProvider } from "./ai.ts";
import { JudgeInputError, executeRemote, normalizeLanguage } from "./judge.ts";
import { InMemoryJudgeQueue } from "./queue.ts";
import { ProblemStore, resolveJudgingProblem } from "./problem-store.ts";
import { SubmissionStore, type StoredSubmission } from "./submissions.ts";
import { resolveLanguages } from "./language-registry.ts";
import { selectExecutionAdapter } from "./execution-adapter.ts";

export interface AdminAuditEntry {
  id: string;
  actorUid: string;
  action: string;
  target: string;
  createdAt: string;
}

export interface ServerOptions {
  provider?: AiProvider | null;
  verifier?: FirebaseTokenVerifier | null;
  syncStore?: SyncStore | null;
  wikiStore?: WikiContentStore | null;
  allowedOrigins?: readonly string[];
  adminUids?: readonly string[];
  maxBodyBytes?: number;
  judgeQueue?: InMemoryJudgeQueue | null;
  submissionStore?: SubmissionStore | null;
  problemStore?: ProblemStore | null;
}

const ADMIN_AUDIT_LOG: AdminAuditEntry[] = [];

function recordAudit(actorUid: string, action: string, target: string): AdminAuditEntry {
  const entry: AdminAuditEntry = {
    id: randomUUID(),
    actorUid,
    action,
    target,
    createdAt: new Date().toISOString(),
  };
  ADMIN_AUDIT_LOG.unshift(entry);
  if (ADMIN_AUDIT_LOG.length > 200) ADMIN_AUDIT_LOG.length = 200;
  return entry;
}

interface ApiError extends Error {
  status: number;
}

function apiError(status: number, message: string): ApiError {
  return Object.assign(new Error(message), { status });
}

function readBody(request: IncomingMessage, limit: number): Promise<string> {
  return new Promise((resolve, reject) => {
    let body = "";
    request.setEncoding("utf8");
    request.on("data", (chunk: string) => {
      body += chunk;
      if (body.length > limit) {
        throw apiError(413, `Request vÆ°á»£t quÃ¡ ${limit} bytes`);
        request.destroy();
      }
    });
    request.on("end", () => resolve(body));
    request.on("error", reject);
  });
}

async function readJsonObject(
  request: IncomingMessage,
  limit: number,
): Promise<Record<string, unknown>> {
  const body = JSON.parse(await readBody(request, limit)) as unknown;
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    throw apiError(400, "Body phai la JSON object");
  }
  return body as Record<string, unknown>;
}

function json(response: ServerResponse, status: number, payload: unknown): void {
  const body = JSON.stringify(payload);
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
    "Cache-Control": "no-store",
  });
  response.end(body);
}

function originAllowed(origin: string | undefined, allowed: readonly string[]): boolean {
  if (!origin) return false;
  return allowed.includes("*") || allowed.includes(origin);
}

function corsHeaders(request: IncomingMessage, options: ServerOptions): Record<string, string> {
  const allowed = options.allowedOrigins ?? ["*"];
  const origin = request.headers.origin;
  if (origin && originAllowed(origin, allowed)) {
    return {
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Headers": "Authorization, Content-Type",
      "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
      Vary: "Origin",
    };
  }
  return {};
}

function bearer(request: IncomingMessage): string | null {
  const header = request.headers.authorization ?? "";
  return header.startsWith("Bearer ") ? header.slice(7) : null;
}

function validateExecuteRequest(input: ExecuteRequest, maxBodyBytes: number): void {
  if (!input || typeof input !== "object") throw apiError(400, "Thieu request body");
  if (!Array.isArray(input.sources) || input.sources.length === 0 || input.sources.length > 32) {
    throw apiError(400, "Sources phai co tu 1 den 32 file");
  }
  const totalBytes = input.sources.reduce((sum, source) => sum + source.content.length, 0);
  if (totalBytes > maxBodyBytes) throw apiError(413, "Tong source vuot qua gioi han cho phep");
  if (!input.toolchainPath || typeof input.toolchainPath !== "string") {
    throw apiError(400, "Thieu toolchainPath");
  }
  const language = String(
    (input as ExecuteRequest & { language?: string }).language ?? "cpp",
  ).toLowerCase();
  const allowed = new Set(["cpp", "cpp17", "c++17", "cpp20", "c++20", "python", "python3", "java"]);
  if (!allowed.has(language)) {
    throw apiError(400, "language chi ho tro cpp17, cpp20, python3, java");
  }
  if (!input.args || !Array.isArray(input.args) || input.args.length > 64) {
    throw apiError(400, "Args khong hop le");
  }
  const isCpp = language.startsWith("cpp") || language.startsWith("c++");
  if (!isCpp && input.args.length > 0) {
    throw apiError(400, "Chi C++ moi dung compiler args");
  }
  const entry = String(input.entryPath ?? "");
  if ((language === "python" || language === "python3") && !entry.endsWith(".py")) {
    throw apiError(400, "Mode Python yeu cau entryPath co duoi .py");
  }
  if (language === "java" && !entry.endsWith(".java")) {
    throw apiError(400, "Mode Java yeu cau entryPath co duoi .java");
  }
  const timeout = Number(input.timeoutMs);
  if (!Number.isFinite(timeout) || timeout <= 0 || timeout > 60_000) {
    throw apiError(400, "timeoutMs phai nam trong khoang 1..60000");
  }
  const outputLimit = Number(input.outputLimitBytes);
  if (!Number.isFinite(outputLimit) || outputLimit <= 0 || outputLimit > 1_048_576) {
    throw apiError(400, "outputLimitBytes phai nam trong khoang 1..1048576");
  }
}

async function authorize(
  request: IncomingMessage,
  options: ServerOptions,
): Promise<{ uid: string | null }> {
  if (!options.verifier) return { uid: null }; // local self-hosted development without Firebase
  const token = bearer(request);
  if (!token) throw apiError(401, "YÃªu cáº§u Firebase ID token");
  try {
    const identity = await options.verifier.verify(token);
    return { uid: identity.uid };
  } catch (error) {
    throw apiError(401, error instanceof Error ? error.message : "Token khÃ´ng há»£p lá»‡");
  }
}

async function authorizeAdmin(
  request: IncomingMessage,
  options: ServerOptions,
): Promise<{ uid: string; role: "admin" | "local-dev-admin" }> {
  const identity = await authorize(request, options);
  const admins = options.adminUids ?? [];
  if (options.verifier) {
    if (!identity.uid || !admins.includes(identity.uid)) {
      throw apiError(403, "YÃªu cáº§u quyá»n Admin (server-side RBAC)");
    }
    return { uid: identity.uid, role: "admin" };
  }
  const devUid = String(request.headers["x-admin-uid"] ?? "");
  if (admins.length > 0 && !admins.includes(devUid)) {
    throw apiError(403, "YÃªu cáº§u quyá»n Admin (server-side RBAC)");
  }
  return { uid: devUid || "local-dev", role: "local-dev-admin" };
}

async function handleTutor(
  request: IncomingMessage,
  response: ServerResponse,
  options: ServerOptions,
) {
  await authorize(request, options);
  if (!options.provider) {
    throw apiError(
      503,
      "Server ch?a c?u h?nh AI provider. ??t AI_PROVIDER v? API key trong m?i tr??ng server (kh?ng d?ng VITE_).",
    );
  }
  const body = JSON.parse(
    await readBody(request, options.maxBodyBytes ?? 2_097_152),
  ) as TutorRequest;
  if (
    !body ||
    !Array.isArray(body.messages) ||
    body.messages.length === 0 ||
    body.messages.length > 20
  ) {
    throw apiError(400, "messages pháº£i cÃ³ tá»« 1 Ä‘áº¿n 20 tin nháº¯n");
  }
  const transcript = body.messages.map((message) => message.content).join("\n");
  if (transcript.length > 20_000) throw apiError(413, "Cuá»™c há»™i thoáº¡i quÃ¡ dÃ i");
  const lesson = body.lessonId
    ? CURRICULUM.lessons.find((item) => item.id === body.lessonId)
    : undefined;
  const messages = buildTutorMessages(body, lesson);
  try {
    json(response, 200, await options.provider.complete(messages));
  } catch (error) {
    throw apiError(502, error instanceof Error ? error.message : "AI provider tháº¥t báº¡i");
  }
}

function requireSyncStore(options: ServerOptions): SyncStore {
  if (!options.syncStore) {
    throw apiError(
      503,
      "Server ch?a c?u h?nh sync store. ??t DATABASE_URL v? ch?y npm run db:migrate -w @platform/server.",
    );
  }
  return options.syncStore;
}

async function handleSyncPush(
  request: IncomingMessage,
  response: ServerResponse,
  options: ServerOptions,
): Promise<void> {
  const identity = await authorize(request, options);
  const body = JSON.parse(await readBody(request, options.maxBodyBytes ?? 2_097_152)) as {
    operations?: unknown;
    uid?: unknown;
  };
  if (!Array.isArray(body.operations)) {
    throw apiError(400, "operations pháº£i lÃ  má»™t máº£ng");
  }
  if (body.operations.length > 500) {
    throw apiError(413, "Tá»‘i Ä‘a 500 operations má»—i request");
  }
  const requestedUid = typeof body.uid === "string" ? body.uid : null;
  if (identity.uid && requestedUid && identity.uid !== requestedUid) {
    throw apiError(403, "UID khÃ´ng khá»›p vá»›i Firebase ID token");
  }
  const uid = identity.uid ?? requestedUid;
  if (!uid) throw apiError(401, "Thiáº¿u uid vÃ  khÃ´ng cÃ³ Firebase ID token");
  const store = requireSyncStore(options);
  json(response, 200, await store.push(body.operations as OutboxOperation[], uid));
}

async function handleSyncPull(
  request: IncomingMessage,
  response: ServerResponse,
  options: ServerOptions,
  url: URL,
): Promise<void> {
  const identity = await authorize(request, options);
  const requestedUid = url.searchParams.get("uid");
  if (identity.uid && requestedUid && identity.uid !== requestedUid) {
    throw apiError(403, "UID khÃ´ng khá»›p vá»›i Firebase ID token");
  }
  const uid = identity.uid ?? requestedUid;
  if (!uid) throw apiError(401, "Thiáº¿u uid vÃ  khÃ´ng cÃ³ Firebase ID token");
  const store = requireSyncStore(options);
  json(response, 200, await store.pull(uid, url.searchParams.get("since")));
}

/** Never serialize internal queue links, rejudge snapshots or hidden testcases to clients. */
function publicSubmission(record: StoredSubmission): Record<string, unknown> {
  const safe: Record<string, unknown> = { ...record };
  for (const key of ["queueSubmissionId", "clientRequestId", "judgeRequest", "tests", "scoring"]) {
    delete safe[key];
  }
  return safe;
}

async function handleSubmissions(
  request: IncomingMessage,
  response: ServerResponse,
  options: ServerOptions,
  url: URL,
): Promise<void> {
  const store = options.submissionStore;
  if (!store) throw apiError(503, "Submission store chua duoc cau hinh");
  const identity = await authorize(request, options);
  const headerUid = String(request.headers["x-admin-uid"] ?? "").trim();
  const actorUid = identity.uid ?? (headerUid || "local-dev");
  const admins = options.adminUids ?? [];
  // Never trust a client-supplied role; admin only from server allow-list.
  const isAdmin = identity.uid
    ? admins.includes(identity.uid)
    : admins.length === 0 || admins.includes(actorUid);

  if (request.method === "POST" && url.pathname === "/api/submissions") {
    const body = JSON.parse(await readBody(request, options.maxBodyBytes ?? 2_097_152)) as {
      problemId?: unknown;
      language?: unknown;
      source?: unknown;
      request?: ExecuteRequest;
      clientRequestId?: unknown;
    };
    if (!body.request) throw apiError(400, "Thieu request");
    validateExecuteRequest(body.request, options.maxBodyBytes ?? 2_097_152);
    if (typeof body.source !== "string" || body.source.length === 0) {
      throw apiError(400, "Thieu source code");
    }
    if (body.request.sources.some((source) => source.content !== body.source)) {
      throw apiError(400, "source phai khop voi request.sources");
    }
    const problemId = typeof body.problemId === "string" ? body.problemId.trim() : "";
    if (!problemId) throw apiError(400, "Thieu problemId");
    // Official submissions score against trusted server-side tests from the managed
    // problem catalog (built-in problems are version 1). Client-supplied tests are ignored.
    const problem = resolveJudgingProblem(options.problemStore, problemId);
    if (!problem) throw apiError(404, "Problem khong ton tai tren server judge");
    const requestedLanguage =
      typeof body.language === "string" ? body.language : (body.request.language ?? "cpp");
    try {
      // Official submissions never accept client-supplied expected outputs/testcases:
      // scoring must use trusted server-side tests only.
      const language = normalizeLanguage(requestedLanguage);
      const requestLanguage = normalizeLanguage(body.request.language ?? "cpp");
      if (language.id !== requestLanguage.id) {
        throw apiError(400, "language khong khop voi request.language");
      }
      const rec = store.create({
        userId: actorUid,
        problemId,
        // The version is decided server-side, not trusted from the client.
        problemVersion: problem.version,
        language: language.id,
        source: body.source,
        request: body.request,
        tests: problem.tests,
        scoring: problem.scoring,
        ...(typeof body.clientRequestId === "string"
          ? { clientRequestId: body.clientRequestId }
          : {}),
      });
      json(response, 202, publicSubmission(rec));
    } catch (error) {
      if (error instanceof JudgeInputError) throw apiError(400, error.message);
      throw error;
    }
    return;
  }

  if (request.method === "GET" && url.pathname === "/api/submissions") {
    const requestedUser = url.searchParams.get("userId");
    if (requestedUser && requestedUser !== actorUid && !isAdmin) {
      throw apiError(403, "Chi duoc xem submission cua chinh minh");
    }
    const all = url.searchParams.get("all") === "true";
    if (all && !isAdmin) throw apiError(403, "Yeu cau quyen Admin");
    const verdict = url.searchParams.get("verdict") ?? undefined;
    const language = url.searchParams.get("language") ?? undefined;
    const problemId = url.searchParams.get("problemId") ?? undefined;
    const status = url.searchParams.get("status") ?? undefined;
    const sort = url.searchParams.get("sort");
    const order = url.searchParams.get("order");
    const result = store.list({
      ...(all ? {} : { userId: requestedUser ?? actorUid }),
      ...(verdict ? { verdict } : {}),
      ...(language ? { language } : {}),
      ...(problemId ? { problemId } : {}),
      ...(status ? { status } : {}),
      ...(sort === "durationMs" || sort === "scorePercent" || sort === "createdAt" ? { sort } : {}),
      ...(order === "asc" || order === "desc" ? { order } : {}),
      limit: Number(url.searchParams.get("limit") ?? 20),
      offset: Number(url.searchParams.get("offset") ?? 0),
    });
    json(response, 200, result);
    return;
  }

  if (request.method === "GET" && url.pathname.startsWith("/api/submissions/")) {
    const id = decodeURIComponent(url.pathname.slice("/api/submissions/".length));
    if (!id || id.includes("/")) throw apiError(404, "Khong tim thay submission");
    const rec = store.get(id);
    if (!rec) throw apiError(404, "Khong tim thay submission");
    // Source code and judge output are visible only to the owner or an admin.
    if (rec.userId !== actorUid && !isAdmin) {
      throw apiError(403, "Khong co quyen xem submission nay");
    }
    json(response, 200, publicSubmission(rec));
    return;
  }

  if (
    request.method === "POST" &&
    url.pathname.startsWith("/api/submissions/") &&
    url.pathname.endsWith("/rejudge")
  ) {
    const admin = await authorizeAdmin(request, options);
    const id = decodeURIComponent(
      url.pathname.slice("/api/submissions/".length, -"/rejudge".length),
    );
    if (!id || id.includes("/")) throw apiError(404, "Khong tim thay submission");
    try {
      const rec = store.rejudge(id, admin.uid);
      recordAudit(admin.uid, "submission.rejudge", `${id} -> ${rec.id}`);
      json(response, 202, publicSubmission(rec));
    } catch (error) {
      if (error instanceof JudgeInputError) throw apiError(400, error.message);
      throw error;
    }
    return;
  }

  if (
    request.method === "POST" &&
    url.pathname.startsWith("/api/submissions/") &&
    url.pathname.endsWith("/report")
  ) {
    const id = decodeURIComponent(
      url.pathname.slice("/api/submissions/".length, -"/report".length),
    );
    if (!id || id.includes("/")) throw apiError(404, "Khong tim thay submission");
    const rec = store.get(id);
    if (!rec) throw apiError(404, "Khong tim thay submission");
    if (rec.userId !== actorUid && !isAdmin) {
      throw apiError(403, "Khong co quyen bao cao submission nay");
    }
    const body = JSON.parse(await readBody(request, options.maxBodyBytes ?? 65_536)) as {
      reason?: unknown;
      kind?: unknown;
    };
    const reason = typeof body.reason === "string" ? body.reason.trim() : "";
    if (!reason) throw apiError(400, "Thieu ly do bao cao");
    const kind = body.kind === "testcase" ? "testcase" : "submission";
    try {
      const report = store.report(id, actorUid, reason, kind);
      recordAudit(actorUid, "submission.report", `${kind}:${id}`);
      json(response, 201, report);
    } catch (error) {
      if (error instanceof JudgeInputError) throw apiError(400, error.message);
      throw error;
    }
    return;
  }

  throw apiError(404, "Khong tim thay endpoint submission");
}

export async function handleRequest(
  request: IncomingMessage,
  response: ServerResponse,
  options: ServerOptions = {},
): Promise<void> {
  const headers = corsHeaders(request, options);
  for (const [key, value] of Object.entries(headers)) response.setHeader(key, value);
  const url = new URL(request.url ?? "/", "http://localhost");

  if (request.method === "OPTIONS") {
    response.writeHead(204, headers);
    response.end();
    return;
  }

  try {
    if (request.method === "GET" && url.pathname === "/api/health") {
      json(response, 200, {
        ok: true,
        service: "cp-learning-server",
        judge: "educational-subprocess",
        auth: options.verifier ? "firebase-id-token" : "disabled-local-development",
        sync: options.syncStore ? "configured" : "unconfigured",
        wiki: options.wikiStore ? "configured" : "unconfigured",
        ai: options.provider ? options.provider.name : "unconfigured",
        lessonCount: CURRICULUM.lessons.length,
      });
      return;
    }

    if (request.method === "POST" && url.pathname === "/api/execute") {
      await authorize(request, options);
      const body = JSON.parse(
        await readBody(request, options.maxBodyBytes ?? 2_097_152),
      ) as ExecuteRequest;
      validateExecuteRequest(body, options.maxBodyBytes ?? 2_097_152);
      try {
        // Synchronous execution endpoint (backward compatible). Runs in an isolated temp dir
        // with timeout/output limits; this is NOT a multi-tenant secure sandbox unless
        // JUDGE_ISOLATION is configured to a verified container/nsjail runtime.
        json(response, 200, await executeRemote(body));
      } catch (error) {
        if (error instanceof JudgeInputError) throw apiError(400, error.message);
        throw error;
      }
      return;
    }

    if (request.method === "GET" && url.pathname === "/api/judge/languages") {
      json(response, 200, { languages: resolveLanguages() });
      return;
    }

    if (request.method === "GET" && url.pathname === "/api/judge/health") {
      const q = options.judgeQueue ?? null;
      json(response, 200, {
        ok: true,
        isolation: (process.env.JUDGE_ISOLATION ?? "local-subprocess").trim() || "local-subprocess",
        queue: q ? q.health() : { ok: false, reason: "queue not configured" },
        submissions: options.submissionStore
          ? { persistenceError: options.submissionStore.persistenceError ?? null }
          : { configured: false },
        problems: options.problemStore
          ? {
              count: options.problemStore.size,
              persistenceError: options.problemStore.persistenceError ?? null,
            }
          : { configured: false },
      });
      return;
    }

    if (request.method === "POST" && url.pathname === "/api/judge/submissions") {
      await authorize(request, options);
      const q = options.judgeQueue;
      if (!q) throw apiError(503, "Judge queue chua duoc cau hinh");
      const body = JSON.parse(await readBody(request, options.maxBodyBytes ?? 2_097_152)) as {
        request?: ExecuteRequest;
        problemId?: unknown;
        clientRequestId?: unknown;
      };
      if (!body.request) throw apiError(400, "Thieu request");
      validateExecuteRequest(body.request, options.maxBodyBytes ?? 2_097_152);
      try {
        const rec = q.enqueue({
          request: body.request,
          ...(typeof body.problemId === "string" ? { problemId: body.problemId } : {}),
          ...(typeof body.clientRequestId === "string"
            ? { clientRequestId: body.clientRequestId }
            : {}),
        });
        json(response, 202, rec);
      } catch (error) {
        if (error instanceof JudgeInputError) throw apiError(400, error.message);
        throw error;
      }
      return;
    }

    if (request.method === "GET" && url.pathname.startsWith("/api/judge/submissions/")) {
      await authorize(request, options);
      const q = options.judgeQueue;
      if (!q) throw apiError(503, "Judge queue chua duoc cau hinh");
      const id = decodeURIComponent(url.pathname.slice("/api/judge/submissions/".length));
      const rec = q.get(id);
      if (!rec) throw apiError(404, "Khong tim thay submission");
      json(response, 200, rec);
      return;
    }

    // Public managed-problem catalog. Hidden tests and expected outputs never leave the
    // server: summaries expose metadata only, details expose explicit samples only.
    if (request.method === "GET" && url.pathname === "/api/problems") {
      const store = options.problemStore;
      json(response, 200, { problems: store ? store.list() : [] });
      return;
    }

    if (request.method === "GET" && url.pathname === "/api/wikiArticles") {
      if (!options.wikiStore) throw apiError(503, "Wiki store chua duoc cau hinh");
      json(response, 200, { articles: await options.wikiStore.listPublished() });
      return;
    }

    if (request.method === "GET" && url.pathname.startsWith("/api/problems/")) {
      const id = decodeURIComponent(url.pathname.slice("/api/problems/".length));
      if (!id || id.includes("/")) throw apiError(404, "Khong tim thay problem");
      const detail = options.problemStore?.detail(id);
      if (!detail || !detail.published) throw apiError(404, "Khong tim thay problem");
      json(response, 200, detail);
      return;
    }

    if (url.pathname === "/api/submissions" || url.pathname.startsWith("/api/submissions/")) {
      await handleSubmissions(request, response, options, url);
      return;
    }

    if (request.method === "POST" && url.pathname === "/api/tutor") {
      await handleTutor(request, response, options);
      return;
    }

    if (request.method === "POST" && url.pathname === "/api/syncOutbox") {
      await handleSyncPush(request, response, options);
      return;
    }

    if (request.method === "GET" && url.pathname === "/api/syncState") {
      await handleSyncPull(request, response, options, url);
      return;
    }

    if (request.method === "GET" && url.pathname === "/api/admin/problems") {
      const admin = await authorizeAdmin(request, options);
      const store = options.problemStore;
      if (!store) throw apiError(503, "Problem catalog chua duoc cau hinh");
      json(response, 200, {
        ok: true,
        actorUid: admin.uid,
        problems: store.adminList(),
        persistenceError: store.persistenceError ?? null,
      });
      return;
    }

    if (request.method === "POST" && url.pathname === "/api/admin/wikiArticles") {
      const admin = await authorizeAdmin(request, options);
      if (!options.wikiStore) throw apiError(503, "Wiki store chua duoc cau hinh");
      const body = await readJsonObject(
        request,
        Math.max(options.maxBodyBytes ?? 2_097_152, 8_388_608),
      );
      if (
        !Array.isArray(body.articles) ||
        body.articles.length === 0 ||
        body.articles.length > 500
      ) {
        throw apiError(400, "articles phai co tu 1 den 500 bai");
      }
      const articles: WikiArticleRecord[] = body.articles.map((raw) => {
        if (
          typeof raw !== "object" ||
          raw === null ||
          Array.isArray(raw) ||
          typeof raw.id !== "string" ||
          !raw.id.trim() ||
          typeof raw.titleVi !== "string" ||
          (raw.track !== "cpp" && raw.track !== "python") ||
          (raw.status !== "draft" && raw.status !== "published")
        ) {
          throw apiError(400, "Bai Wiki khong dung dinh dang");
        }
        return raw as WikiArticleRecord;
      });
      await options.wikiStore.upsertMany(articles);
      recordAudit(admin.uid, "wiki.bulk-upsert", `${articles.length} articles`);
      json(response, 200, { ok: true, count: articles.length });
      return;
    }

    if (request.method === "POST" && url.pathname === "/api/admin/problems") {
      const admin = await authorizeAdmin(request, options);
      const store = options.problemStore;
      if (!store) throw apiError(503, "Problem catalog chua duoc cau hinh");
      const body = await readJsonObject(
        request,
        Math.max(options.maxBodyBytes ?? 2_097_152, 8_388_608),
      );
      const record = store.create(body, admin.uid);
      recordAudit(admin.uid, "problem.create", `${record.id}@${record.version}`);
      json(response, 201, { ok: true, problem: record });
      return;
    }

    if (url.pathname.startsWith("/api/admin/problems/")) {
      const admin = await authorizeAdmin(request, options);
      const store = options.problemStore;
      if (!store) throw apiError(503, "Problem catalog chua duoc cau hinh");
      const id = decodeURIComponent(url.pathname.slice("/api/admin/problems/".length));
      if (!id || id.includes("/")) throw apiError(404, "Khong tim thay problem");
      if (request.method === "GET") {
        const record = store.get(id);
        if (!record) throw apiError(404, "Khong tim thay problem");
        json(response, 200, { ok: true, problem: record });
        return;
      }
      if (request.method === "PUT") {
        const body = await readJsonObject(
          request,
          Math.max(options.maxBodyBytes ?? 2_097_152, 8_388_608),
        );
        const record = store.update(id, body, admin.uid);
        recordAudit(admin.uid, "problem.update", `${record.id}@${record.version}`);
        json(response, 200, { ok: true, problem: record });
        return;
      }
      throw apiError(405, "Phuong thuc khong duoc ho tro");
    }

    if (request.method === "GET" && url.pathname === "/api/admin/submissions") {
      const admin = await authorizeAdmin(request, options);
      const store = options.submissionStore;
      if (!store) throw apiError(503, "Submission store chua duoc cau hinh");
      const result = store.list({
        ...(url.searchParams.get("userId") ? { userId: url.searchParams.get("userId")! } : {}),
        ...(url.searchParams.get("problemId")
          ? { problemId: url.searchParams.get("problemId")! }
          : {}),
        ...(url.searchParams.get("verdict") ? { verdict: url.searchParams.get("verdict")! } : {}),
        ...(url.searchParams.get("language")
          ? { language: url.searchParams.get("language")! }
          : {}),
        ...(url.searchParams.get("status") ? { status: url.searchParams.get("status")! } : {}),
        limit: Number(url.searchParams.get("limit") ?? 50),
        offset: Number(url.searchParams.get("offset") ?? 0),
      });
      json(response, 200, {
        ok: true,
        actorUid: admin.uid,
        ...result,
        persistenceError: store.persistenceError ?? null,
      });
      return;
    }

    if (request.method === "GET" && url.pathname === "/api/admin/judge/errors") {
      const admin = await authorizeAdmin(request, options);
      const queue = options.judgeQueue;
      if (!queue) throw apiError(503, "Judge queue chua duoc cau hinh");
      const errors = queue.list({
        status: "ERROR",
        limit: Number(url.searchParams.get("limit") ?? 50),
      });
      json(response, 200, {
        ok: true,
        actorUid: admin.uid,
        worker: queue.health(),
        ...errors,
      });
      return;
    }

    if (request.method === "GET" && url.pathname === "/api/admin/reports") {
      const admin = await authorizeAdmin(request, options);
      const store = options.submissionStore;
      if (!store) throw apiError(503, "Submission store chua duoc cau hinh");
      const status = url.searchParams.get("status");
      json(response, 200, {
        ok: true,
        actorUid: admin.uid,
        reports: store.listReports(status === "OPEN" || status === "RESOLVED" ? { status } : {}),
      });
      return;
    }

    if (
      request.method === "POST" &&
      url.pathname.startsWith("/api/admin/reports/") &&
      url.pathname.endsWith("/resolve")
    ) {
      const admin = await authorizeAdmin(request, options);
      const store = options.submissionStore;
      if (!store) throw apiError(503, "Submission store chua duoc cau hinh");
      const id = decodeURIComponent(
        url.pathname.slice("/api/admin/reports/".length, -"/resolve".length),
      );
      if (!id || id.includes("/")) throw apiError(404, "Khong tim thay report");
      try {
        const report = store.resolveReport(id, admin.uid);
        recordAudit(admin.uid, "report.resolve", id);
        json(response, 200, report);
      } catch (error) {
        if (error instanceof JudgeInputError) throw apiError(400, error.message);
        throw error;
      }
      return;
    }

    if (request.method === "GET" && url.pathname === "/api/admin/overview") {
      const admin = await authorizeAdmin(request, options);
      json(response, 200, {
        ok: true,
        role: admin.role,
        actorUid: admin.uid,
        lessonCount: CURRICULUM.lessons.length,
        problemCount: (options.problemStore?.size ?? 0) + BUILTIN_PROBLEMS.length,
        managedProblemCount: options.problemStore?.size ?? 0,
        auditCount: ADMIN_AUDIT_LOG.length,
        recentAudits: ADMIN_AUDIT_LOG.slice(0, 20),
        judgeMode: "educational-subprocess",
      });
      return;
    }

    if (request.method === "POST" && url.pathname === "/api/admin/audit") {
      const admin = await authorizeAdmin(request, options);
      const body = JSON.parse(await readBody(request, options.maxBodyBytes ?? 65_536)) as {
        action?: unknown;
        target?: unknown;
      };
      const action = typeof body.action === "string" ? body.action.trim() : "";
      if (!action || action.length > 120) {
        throw apiError(400, "action pháº£i lÃ  chuá»—i khÃ´ng rá»—ng tá»‘i Ä‘a 120 kÃ½ tá»±");
      }
      const target = typeof body.target === "string" ? body.target.trim().slice(0, 120) : "system";
      const entry = recordAudit(admin.uid, action, target || "system");
      json(response, 201, { ok: true, entry });
      return;
    }

    json(response, 404, { error: "Kh?ng t?m th?y endpoint" });
  } catch (error) {
    const status =
      error instanceof Error && "status" in error ? Number((error as ApiError).status) : 500;
    const message = error instanceof Error ? error.message : "L?i server kh?ng x?c ??nh";
    if (status === 500) console.error("[server]", error);
    json(response, status, { error: message });
  }
}

export function optionsFromEnv(
  env: Record<string, string | undefined> = process.env,
): ServerOptions {
  const provider = providerFromEnv(env);
  const verifier = env.FIREBASE_PROJECT_ID
    ? new FirebaseTokenVerifier(env.FIREBASE_PROJECT_ID)
    : null;
  const pool = env.DATABASE_URL
    ? new Pool({
        connectionString: env.DATABASE_URL,
        ...(env.DATABASE_SSL === "true" ? { ssl: { rejectUnauthorized: false } } : {}),
      })
    : null;
  const syncStore = pool ? createPostgresSyncProvider({ pool: pool as unknown as PoolLike }) : null;
  const wikiStore = pool ? createPostgresWikiStore(pool as unknown as PoolLike) : null;
  const allowedOrigins = env.SERVER_ALLOWED_ORIGINS
    ? env.SERVER_ALLOWED_ORIGINS.split(",")
        .map((value) => value.trim())
        .filter(Boolean)
    : ["*"];
  const adminUids = env.ADMIN_UIDS
    ? env.ADMIN_UIDS.split(",")
        .map((value) => value.trim())
        .filter(Boolean)
    : [];
  const maxBodyBytes = Number(env.SERVER_MAX_BODY_BYTES ?? 2_097_152);
  // Select isolation adapter explicitly; unsupported modes throw at startup (no false security claim).
  selectExecutionAdapter(env);
  const judgeIsolation = env.JUDGE_ISOLATION?.trim() || "local-subprocess";
  const judgeVersion = env.JUDGE_VERSION?.trim() || "phase06-local-subprocess-v1";
  const judgeQueue = new InMemoryJudgeQueue({
    maxConcurrency: Number(env.JUDGE_MAX_CONCURRENCY ?? 1),
    maxQueue: Number(env.JUDGE_MAX_QUEUE ?? 100),
    isolation: judgeIsolation,
    judgeVersion,
  });
  judgeQueue.start();
  const problemStore = new ProblemStore({
    filePath: env.PROBLEMS_FILE?.trim() || ".data/problems.json",
  });
  return {
    ...(provider ? { provider } : { provider: null }),
    ...(verifier ? { verifier } : { verifier: null }),
    ...(syncStore ? { syncStore } : { syncStore: null }),
    ...(wikiStore ? { wikiStore } : { wikiStore: null }),
    allowedOrigins,
    adminUids,
    maxBodyBytes,
    judgeQueue,
    problemStore,
    submissionStore: new SubmissionStore(judgeQueue, {
      filePath: env.JUDGE_SUBMISSIONS_FILE?.trim() || ".data/submissions.json",
      judgeVersion,
      isolation: judgeIsolation,
      // Rejudge resolves the exact judged revision (including history) after a restart.
      resolveTrustedProblem: (problemId, version) => {
        const resolved = resolveJudgingProblem(problemStore, problemId, version);
        return resolved ? { tests: resolved.tests, scoring: resolved.scoring } : null;
      },
    }),
  };
}

export function startServer(options: ServerOptions = optionsFromEnv()) {
  const server = createServer((request, response) => {
    void handleRequest(request, response, options);
  });
  const port = Number(process.env.SERVER_PORT ?? 8787);
  server.listen(Number.isFinite(port) ? port : 8787, "127.0.0.1");
  return server;
}

if (process.argv[1]?.endsWith("index.ts")) {
  const server = startServer();
  server.once("listening", () => {
    const address = server.address();
    const port =
      typeof address === "object" && address
        ? address.port
        : Number(process.env.SERVER_PORT ?? 8787);
    console.log(`CP Learning server listening on http://127.0.0.1:${port}`);
  });
}

export { FirebaseTokenVerifier } from "./auth.ts";
export { createGeminiProvider, createOpenAiCompatibleProvider, providerFromEnv } from "./ai.ts";
export { JudgeInputError, executeRemote, newExecutionId, parseDiagnostics } from "./judge.ts";
export { randomUUID };
