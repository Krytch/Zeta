import { createServer, type Server } from "node:http";
import { generateKeyPairSync, sign } from "node:crypto";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { COMPILER_PROFILES } from "@platform/config";
import { BUILTIN_PROBLEMS } from "@platform/problems";
import type { ExecuteRequest, TestCase } from "@platform/shared-types";
import {
  FirebaseTokenVerifier,
  createOpenAiCompatibleProvider,
  handleRequest,
  type ServerOptions,
} from "./index.ts";
import type { WikiArticleRecord, WikiContentStore } from "@platform/postgres-sync";
import { parseDiagnostics } from "./judge.ts";
import { InMemoryJudgeQueue } from "./queue.ts";
import { ProblemStore, resolveJudgingProblem } from "./problem-store.ts";
import { SubmissionStore } from "./submissions.ts";

const gppAvailable = spawnSync("g++", ["--version"], { stdio: "ignore" }).status === 0;
const pythonAvailable = (() => {
  for (const cmd of ["python", "python3", "py"]) {
    const r = spawnSync(cmd, ["--version"], { stdio: "ignore" });
    if (r.status === 0) return cmd;
  }
  return null;
})();
const openServers: Server[] = [];
const openQueues: InMemoryJudgeQueue[] = [];
const tempDirs: string[] = [];

afterEach(async () => {
  for (const queue of openQueues.splice(0)) queue.stop();
  for (const dir of tempDirs.splice(0)) rmSync(dir, { recursive: true, force: true });
  await Promise.all(
    openServers
      .splice(0)
      .map((server) => new Promise<void>((resolve) => server.close(() => resolve()))),
  );
});

async function listeningServer(overrides: Partial<ServerOptions> = {}): Promise<string> {
  const server = createServer((request, response) => {
    void handleRequest(request, response, {
      provider: null,
      verifier: null,
      syncStore: null,
      allowedOrigins: ["http://localhost:5173"],
      ...overrides,
    });
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  openServers.push(server);
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("Server address unavailable");
  return `http://127.0.0.1:${address.port}`;
}

function cppRequest(
  source: string,
  options: { stdin?: string; timeoutMs?: number; language?: "cpp" } = {},
): ExecuteRequest {
  return {
    executionId: `test_${Math.random().toString(36).slice(2)}`,
    projectId: "problem-1",
    toolchainPath: "g++",
    standard: "c++17",
    args: [...(COMPILER_PROFILES[0]?.args ?? [])],
    sources: [{ path: "main.cpp", content: source }],
    entryPath: "main.cpp",
    timeoutMs: options.timeoutMs ?? 10_000,
    compileTimeoutMs: 30_000,
    outputLimitBytes: 65_536,
    stdin: options.stdin ?? "",
    language: options.language ?? "cpp",
  };
}

async function submissionServer(overrides: Partial<ServerOptions> = {}): Promise<{
  url: string;
  queue: InMemoryJudgeQueue;
  store: SubmissionStore;
}> {
  const queue = new InMemoryJudgeQueue({ maxConcurrency: 1, pollMs: 5 });
  openQueues.push(queue);
  queue.start();
  const directory = mkdtempSync(path.join(tmpdir(), "cp-submissions-"));
  tempDirs.push(directory);
  const store = new SubmissionStore(queue, {
    filePath: path.join(directory, "submissions.json"),
    dedupeWindowMs: 5_000,
  });
  const url = await listeningServer({ judgeQueue: queue, submissionStore: store, ...overrides });
  return { url, queue, store };
}

describe("Supabase-backed Wiki API", () => {
  it("returns published Wiki entries and restricts bulk writes to administrators", async () => {
    const rows: WikiArticleRecord[] = [];
    const wikiStore: WikiContentStore = {
      listPublished: async () => rows.filter((article) => article.status === "published"),
      upsertMany: async (articles) => {
        rows.push(...articles);
      },
    };
    const url = await listeningServer({
      wikiStore,
      adminUids: ["admin-user"],
    });

    const denied = await fetch(`${url}/api/admin/wikiArticles`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ articles: [] }),
    });
    expect(denied.status).toBe(403);

    const article: WikiArticleRecord = {
      id: "binary-search",
      titleVi: "Tìm kiếm nhị phân",
      track: "cpp",
      status: "published",
    };
    const saved = await fetch(`${url}/api/admin/wikiArticles`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Admin-Uid": "admin-user",
      },
      body: JSON.stringify({ articles: [article] }),
    });
    expect(saved.status).toBe(200);
    expect(await saved.json()).toMatchObject({ ok: true, count: 1 });

    const response = await fetch(`${url}/api/wikiArticles`);
    expect(await response.json()).toMatchObject({ articles: [article] });
  });
});

async function waitForSubmission(
  url: string,
  id: string,
  token: string,
  timeoutMs = 20_000,
): Promise<Record<string, unknown>> {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    const response = await fetch(`${url}/api/submissions/${id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (response.status !== 200) throw new Error(`Submission read failed: ${response.status}`);
    const body = (await response.json()) as Record<string, unknown>;
    if (body.status === "DONE" || body.status === "ERROR") return body;
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
  throw new Error("Timed out waiting for submission");
}

async function submit(
  url: string,
  token: string,
  body: {
    problemId: string;
    problemVersion?: number;
    language: string;
    source: string;
    request: ExecuteRequest;
    clientRequestId?: string;
    /** Client attempts to smuggle testcases must be ignored by the server. */
    tests?: unknown;
  },
): Promise<Response> {
  return fetch(`${url}/api/submissions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  });
}

function base64url(input: Buffer | string): string {
  return Buffer.from(input)
    .toString("base64")
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
}

describe("judge contract", () => {
  it("parses GCC diagnostics into structured entries", () => {
    const diagnostics = parseDiagnostics(
      "main.cpp:7:3: error: 'x' was not declared\nmain.cpp:9:1: warning: unused variable\n",
    );
    expect(diagnostics).toHaveLength(2);
    expect(diagnostics[0]).toMatchObject({ severity: "error", line: 7, column: 3 });
    expect(diagnostics[1]?.severity).toBe("warning");
  });

  it("runs Python source through /api/execute (syntax check + run)", async () => {
    if (!pythonAvailable) return;
    const request: ExecuteRequest = {
      executionId: "test_py",
      projectId: "p1",
      toolchainPath: pythonAvailable,
      standard: "c++17",
      args: [],
      sources: [
        {
          path: "main.py",
          content:
            "import sys\n\n# sum two ints\nprint(sum(map(int, sys.stdin.read().strip().split())))\n",
        },
      ],
      entryPath: "main.py",
      timeoutMs: 5_000,
      compileTimeoutMs: 5_000,
      outputLimitBytes: 65_536,
      stdin: "2 40\n",
      language: "python",
    };
    const url = await listeningServer();
    const response = await fetch(`${url}/api/execute`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(request),
    });
    expect(response.status).toBe(200);
    const result = (await response.json()) as {
      compile: { ok: boolean };
      run: { stdout: string; ok: boolean } | null;
    };
    expect(result.compile.ok).toBe(true);
    expect(result.run?.ok).toBe(true);
    expect(result.run?.stdout.trim()).toBe("42");
  });

  it("returns CE diagnostics for Python syntax errors", async () => {
    if (!pythonAvailable) return;
    const request: ExecuteRequest = {
      executionId: "test_py_ce",
      projectId: "p1",
      toolchainPath: pythonAvailable,
      standard: "c++17",
      args: [],
      sources: [{ path: "main.py", content: "def broken(:\n    pass\n" }],
      entryPath: "main.py",
      timeoutMs: 5_000,
      compileTimeoutMs: 5_000,
      outputLimitBytes: 65_536,
      stdin: "",
      language: "python",
    };
    const url = await listeningServer();
    const response = await fetch(`${url}/api/execute`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(request),
    });
    expect(response.status).toBe(200);
    const result = (await response.json()) as {
      compile: { ok: boolean; diagnostics: Array<{ message: string }> };
      run: unknown;
    };
    expect(result.compile.ok).toBe(false);
    expect(result.run).toBeNull();
    expect(result.compile.diagnostics.length).toBeGreaterThan(0);
  });

  it("rejects unsafe paths and missing toolchain before spawning", async () => {
    const source = '#include <iostream>\nint main(){ std::cout << "OK"; }\n';
    const request: ExecuteRequest = {
      executionId: "test_1",
      projectId: "p1",
      toolchainPath: "g++",
      standard: "c++17",
      args: [...(COMPILER_PROFILES[0]?.args ?? [])],
      sources: [{ path: "../escape.cpp", content: source }],
      entryPath: "../escape.cpp",
      timeoutMs: 5_000,
      outputLimitBytes: 65_536,
      stdin: "",
    };
    const url = await listeningServer();
    const response = await fetch(`${url}/api/execute`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(request),
    });
    expect(response.status).toBe(400);
    expect((await response.json()).error).toContain("absolute");
  });

  it("compiles and runs real C++ through the configured toolchain", async () => {
    if (!gppAvailable) return; // CI machines without g++ still run the contract tests above
    const request: ExecuteRequest = {
      executionId: "test_real",
      projectId: "p1",
      toolchainPath: "g++",
      standard: "c++17",
      args: [...(COMPILER_PROFILES[0]?.args ?? [])],
      sources: [
        { path: "main.cpp", content: '#include <iostream>\nint main(){ std::cout << "OK"; }\n' },
      ],
      entryPath: "main.cpp",
      timeoutMs: 10_000,
      outputLimitBytes: 65_536,
      stdin: "",
    };
    const url = await listeningServer();
    const response = await fetch(`${url}/api/execute`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(request),
    });
    expect(response.status).toBe(200);
    const result = await response.json();
    expect(result.compile.ok).toBe(true);
    expect(result.run.stdout).toBe("OK");
  }, 30_000);
});

describe("submission and evaluation system", () => {
  const verifier = {
    verify: async (token: string) => ({
      uid: token === "token-a" ? "uid-a" : token === "token-admin" ? "admin-1" : "uid-b",
      email: null,
    }),
  } as unknown as FirebaseTokenVerifier;

  it("judges a real C++ submission, dedupes repeated requests and protects source access", async () => {
    if (!gppAvailable) return;
    const { url } = await submissionServer({ verifier, adminUids: ["admin-1"] });
    const source =
      "#include <iostream>\nint main(){int a,b;if(std::cin>>a>>b) std::cout<<a+b;else std::cout<<42;}\n";
    const request = cppRequest(source, { stdin: "2 40\n" });
    const body = {
      problemId: "p-sum-ab",
      // Clients cannot pin a problem revision; the server assigns the judged version.
      problemVersion: 3,
      language: "cpp17",
      source,
      request,
      clientRequestId: "accidental-double-click",
      // Must be ignored: official scoring uses server-owned tests only.
      tests: [{ id: "t1", name: "fake", input: "1 1\n", expectedOutput: "999" }],
    } as const;

    const first = await submit(url, "token-a", body);
    expect(first.status).toBe(202);
    const created = (await first.json()) as Record<string, unknown>;
    expect(typeof created.id).toBe("string");
    expect(created).not.toHaveProperty("judgeRequest");
    expect(created).not.toHaveProperty("tests");
    expect(created).not.toHaveProperty("queueSubmissionId");

    const duplicate = await submit(url, "token-a", body);
    expect(duplicate.status).toBe(202);
    const duplicateBody = (await duplicate.json()) as Record<string, unknown>;
    expect(duplicateBody.id).toBe(created.id);

    const finished = await waitForSubmission(url, String(created.id), "token-a");
    expect(finished.status).toBe("DONE");
    expect(finished.verdict).toBe("AC");
    expect(finished.problemVersion).toBe(1);
    expect(finished.source).toBe(source);
    expect(Array.isArray(finished.timeline)).toBe(true);
    expect(finished.scorePercent).toBe(100);
    expect(finished.testResults).toHaveLength(10);
    expect(
      (finished.testResults as Array<{ verdict: string; passed: boolean }>).every(
        (test) => test.verdict === "AC" && test.passed,
      ),
    ).toBe(true);
    expect(finished.compileOutput).toMatchObject({ ok: true, exitCode: 0 });

    const history = await fetch(`${url}/api/submissions`, {
      headers: { Authorization: "Bearer token-a" },
    });
    expect(history.status).toBe(200);
    const historyBody = (await history.json()) as {
      total: number;
      items: Array<Record<string, unknown>>;
    };
    expect(historyBody.total).toBe(1);
    expect(historyBody.items[0]).not.toHaveProperty("source");
    expect(historyBody.items[0]?.hasSource).toBe(true);

    const otherHistory = await fetch(`${url}/api/submissions`, {
      headers: { Authorization: "Bearer token-b" },
    });
    expect(((await otherHistory.json()) as { total: number }).total).toBe(0);

    const forbidden = await fetch(`${url}/api/submissions/${created.id}`, {
      headers: { Authorization: "Bearer token-b" },
    });
    expect(forbidden.status).toBe(403);

    const adminAll = await fetch(`${url}/api/admin/submissions`, {
      headers: { Authorization: "Bearer token-admin" },
    });
    expect(adminAll.status).toBe(200);
    expect(((await adminAll.json()) as { total: number }).total).toBe(1);

    const rejudge = await fetch(`${url}/api/submissions/${created.id}/rejudge`, {
      method: "POST",
      headers: { Authorization: "Bearer token-admin" },
    });
    expect(rejudge.status).toBe(202);
    const rejudged = (await rejudge.json()) as Record<string, unknown>;
    expect(rejudged.rejudgeOf).toBe(created.id);
    expect(typeof rejudged.id).toBe("string");
    const rejudgedDone = await waitForSubmission(url, String(rejudged.id), "token-a");
    expect(rejudgedDone.verdict).toBe("AC");

    const original = await fetch(`${url}/api/submissions/${created.id}`, {
      headers: { Authorization: "Bearer token-a" },
    });
    const originalBody = (await original.json()) as { rejudgeIds: string[] };
    expect(originalBody.rejudgeIds).toContain(rejudged.id);

    const report = await fetch(`${url}/api/submissions/${created.id}/report`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer token-a" },
      body: JSON.stringify({ reason: "Test bi loi", kind: "testcase" }),
    });
    expect(report.status).toBe(201);
    const reportBody = (await report.json()) as { id: string; status: string };
    expect(reportBody.status).toBe("OPEN");

    const adminReports = await fetch(`${url}/api/admin/reports`, {
      headers: { Authorization: "Bearer token-admin" },
    });
    expect(adminReports.status).toBe(200);
    expect(((await adminReports.json()) as { reports: unknown[] }).reports).toHaveLength(1);

    const resolve = await fetch(`${url}/api/admin/reports/${reportBody.id}/resolve`, {
      method: "POST",
      headers: { Authorization: "Bearer token-admin" },
    });
    expect(resolve.status).toBe(200);
    expect(((await resolve.json()) as { status: string }).status).toBe("RESOLVED");

    const inaccessibleReports = await fetch(`${url}/api/admin/reports`, {
      headers: { Authorization: "Bearer token-a" },
    });
    expect(inaccessibleReports.status).toBe(403);
  }, 40_000);

  it("rejects unknown problems so official scoring never runs without trusted tests", async () => {
    const { url } = await submissionServer({ verifier });
    const source = "int main(){return 0;}\n";
    const response = await submit(url, "token-a", {
      problemId: "does-not-exist",
      language: "cpp17",
      source,
      request: cppRequest(source),
    });
    expect(response.status).toBe(404);
  });

  it("re-resolves trusted built-in tests when rejudging after a store restart", async () => {
    if (!gppAvailable) return;
    const dir = mkdtempSync(path.join(tmpdir(), "cp-rejudge-"));
    tempDirs.push(dir);
    const filePath = path.join(dir, "submissions.json");
    const source = "#include <iostream>\nint main(){int a,b;if(std::cin>>a>>b)std::cout<<a+b;}\n";
    const problem = BUILTIN_PROBLEMS.find((candidate) => candidate.id === "p-sum-ab");
    expect(problem).toBeDefined();

    const queue1 = new InMemoryJudgeQueue({ maxConcurrency: 1, pollMs: 5 });
    openQueues.push(queue1);
    queue1.start();
    const store1 = new SubmissionStore(queue1, { filePath, dedupeWindowMs: 0 });
    const created = store1.create({
      userId: "uid-a",
      problemId: "p-sum-ab",
      language: "cpp17",
      source,
      request: cppRequest(source),
      tests: problem?.tests ?? [],
    });
    for (let i = 0; i < 400; i++) {
      const current = store1.get(created.id);
      if (current?.status === "DONE" || current?.status === "ERROR") break;
      await new Promise((resolve) => setTimeout(resolve, 25));
    }
    expect(store1.get(created.id)?.status).toBe("DONE");
    queue1.stop();

    // A new process rehydrates the store from JSON; tests were intentionally not persisted.
    const queue2 = new InMemoryJudgeQueue({ maxConcurrency: 1, pollMs: 5 });
    openQueues.push(queue2);
    queue2.start();
    const store2 = new SubmissionStore(queue2, { filePath, dedupeWindowMs: 0 });
    const rejudged = store2.rejudge(created.id, "admin-1");
    for (let i = 0; i < 400; i++) {
      const current = store2.get(rejudged.id);
      if (current?.status === "DONE" || current?.status === "ERROR") break;
      await new Promise((resolve) => setTimeout(resolve, 25));
    }
    const done = store2.get(rejudged.id);
    expect(done?.status).toBe("DONE");
    expect(done?.verdict).toBe("AC");
    expect(done?.testResults).toHaveLength(problem?.tests.length ?? 0);
    expect(done?.rejudgeOf).toBe(created.id);
  }, 40_000);

  it("rejudges a managed problem with the captured version after a catalog restart", async () => {
    if (!gppAvailable) return;
    const dir = mkdtempSync(path.join(tmpdir(), "cp-managed-rejudge-"));
    tempDirs.push(dir);
    const problemsFile = path.join(dir, "problems.json");
    const submissionsFile = path.join(dir, "submissions.json");
    const problemStore = new ProblemStore({ filePath: problemsFile });
    problemStore.create(
      {
        id: "p-managed-restart",
        titleVi: "Tong hai so",
        statementVi: "In tong hai so.",
        difficulty: "easy",
        published: true,
        tests: [
          { id: "sample", name: "Mau", input: "2 3\n", expectedOutput: "5", hidden: false },
          { id: "private", name: "An", input: "7 8\n", expectedOutput: "15", hidden: true },
        ],
        subtasks: [
          { id: "all", nameVi: "Toan bo", points: 100, testCaseIds: ["sample", "private"] },
        ],
        maxPoints: 100,
      },
      "admin-1",
    );
    const source = "#include <iostream>\nint main(){int a,b;if(std::cin>>a>>b)std::cout<<a+b;}\n";
    const queue1 = new InMemoryJudgeQueue({ maxConcurrency: 1, pollMs: 5 });
    openQueues.push(queue1);
    queue1.start();
    const resolver = (problemId: string, version: number | undefined) => {
      const resolved = resolveJudgingProblem(problemStore, problemId, version);
      return resolved ? { tests: resolved.tests, scoring: resolved.scoring } : null;
    };
    const store1 = new SubmissionStore(queue1, {
      filePath: submissionsFile,
      dedupeWindowMs: 0,
      resolveTrustedProblem: resolver,
    });
    const v1 = resolveJudgingProblem(problemStore, "p-managed-restart");
    expect(v1?.version).toBe(1);
    const created = store1.create({
      userId: "uid-a",
      problemId: "p-managed-restart",
      language: "cpp17",
      source,
      request: cppRequest(source),
      ...(v1 ? { problemVersion: v1.version, tests: v1.tests, scoring: v1.scoring } : {}),
    });
    for (let i = 0; i < 400; i++) {
      const current = store1.get(created.id);
      if (current?.status === "DONE" || current?.status === "ERROR") break;
      await new Promise((resolve) => setTimeout(resolve, 25));
    }
    expect(store1.get(created.id)?.verdict).toBe("AC");
    queue1.stop();

    // A restart rehydrates both stores; submissions never persisted tests, so rejudge must
    // resolve the exact catalog revision (version 1) rather than the latest version 2.
    const reloadedProblems = new ProblemStore({ filePath: problemsFile });
    reloadedProblems.update(
      "p-managed-restart",
      {
        tests: [
          { id: "sample", name: "Mau", input: "2 3\n", expectedOutput: "5", hidden: false },
          { id: "private", name: "An", input: "7 8\n", expectedOutput: "99", hidden: true },
        ],
      },
      "admin-1",
    );
    const queue2 = new InMemoryJudgeQueue({ maxConcurrency: 1, pollMs: 5 });
    openQueues.push(queue2);
    queue2.start();
    const store2 = new SubmissionStore(queue2, {
      filePath: submissionsFile,
      dedupeWindowMs: 0,
      resolveTrustedProblem: (problemId, version) => {
        const resolved = resolveJudgingProblem(reloadedProblems, problemId, version);
        return resolved ? { tests: resolved.tests, scoring: resolved.scoring } : null;
      },
    });
    const rejudged = store2.rejudge(created.id, "admin-1");
    for (let i = 0; i < 400; i++) {
      const current = store2.get(rejudged.id);
      if (current?.status === "DONE" || current?.status === "ERROR") break;
      await new Promise((resolve) => setTimeout(resolve, 25));
    }
    const done = store2.get(rejudged.id);
    expect(done?.status).toBe("DONE");
    expect(done?.verdict).toBe("AC");
    expect(done?.problemVersion).toBe(1);
    expect(done?.testResults).toHaveLength(2);
  }, 40_000);

  it("reports compilation errors and runtime errors through the same pipeline", async () => {
    if (!gppAvailable) return;
    const { url } = await submissionServer({ verifier, adminUids: ["admin-1"] });
    const broken = "#include <iostream>\nint main( { return 0; }\n";
    const ceResponse = await submit(url, "token-a", {
      problemId: "p-sum-ab",
      language: "cpp17",
      source: broken,
      request: cppRequest(broken),
    });
    expect(ceResponse.status).toBe(202);
    const ce = (await ceResponse.json()) as { id: string };
    const ceResult = await waitForSubmission(url, ce.id, "token-a");
    expect(ceResult.verdict).toBe("CE");
    expect((ceResult.compileOutput as { stderr: string }).stderr.length).toBeGreaterThan(0);

    const runtime = "int main(){ return 3; }\n";
    const reResponse = await submit(url, "token-a", {
      problemId: "p-sum-ab",
      language: "cpp17",
      source: runtime,
      request: cppRequest(runtime),
    });
    expect(reResponse.status).toBe(202);
    const re = (await reResponse.json()) as { id: string };
    const reResult = await waitForSubmission(url, re.id, "token-a");
    expect(reResult.verdict).toBe("RE");
  }, 40_000);

  it("enforces the execution timeout and returns TLE", async () => {
    if (!gppAvailable) return;
    const { url } = await submissionServer({ verifier });
    const source = "int main(){ volatile long long x = 0; for(;;){ x = x + 1; } }\n";
    const response = await submit(url, "token-a", {
      problemId: "p-sum-ab",
      language: "cpp17",
      source,
      request: cppRequest(source, { timeoutMs: 200 }),
    });
    expect(response.status).toBe(202);
    const created = (await response.json()) as { id: string };
    const result = await waitForSubmission(url, created.id, "token-a");
    expect(result.verdict).toBe("TLE");
  }, 40_000);

  it("scores trusted per-testcase runs in backend code (WA and partial percent)", async () => {
    if (!gppAvailable) return;
    const { store } = await submissionServer({ verifier });
    const source = "#include <iostream>\nint main(){long long n;std::cin>>n;std::cout<<n*2;}\n";
    const request = cppRequest(source);
    const tests: TestCase[] = [
      { id: "t1", name: "1", input: "1\n", expectedOutput: "2" },
      { id: "t2", name: "2", input: "2\n", expectedOutput: "4" },
      { id: "t3", name: "3", input: "3\n", expectedOutput: "7" },
    ];
    const created = store.create({
      userId: "uid-a",
      problemId: "problem-tests",
      language: "cpp17",
      source,
      request,
      tests,
    });
    const started = Date.now();
    let current = store.get(created.id) as Record<string, unknown> | null;
    while (
      current &&
      current.status !== "DONE" &&
      current.status !== "ERROR" &&
      Date.now() - started < 20_000
    ) {
      await new Promise((resolve) => setTimeout(resolve, 25));
      current = store.get(created.id) as Record<string, unknown> | null;
    }
    expect(current?.status).toBe("DONE");
    expect(current?.verdict).toBe("WA");
    expect(current?.scorePercent).toBe(67);
    const summaries = current?.testResults as Array<{ verdict: string }>;
    expect(summaries.map((test) => test.verdict)).toEqual(["AC", "AC", "WA"]);
  }, 40_000);
});

describe("managed problem catalog API", () => {
  const verifier = {
    verify: async (token: string) => ({
      uid: token === "token-admin" ? "admin-1" : "uid-a",
      email: null,
    }),
  } as unknown as FirebaseTokenVerifier;

  it("creates, publishes and judges a managed problem without leaking hidden tests", async () => {
    if (!gppAvailable) return;
    const problemStore = new ProblemStore();
    const { url } = await submissionServer({
      verifier,
      adminUids: ["admin-1"],
      problemStore,
    });
    const problem = {
      id: "p-managed-sum",
      titleVi: "Tong hai so (quan ly)",
      statementVi: "Nhap hai so nguyen, in tong.",
      inputVi: "Hai so nguyen.",
      outputVi: "Tong.",
      difficulty: "easy",
      tags: ["math"],
      timeLimitMs: 5_000,
      memoryLimitMb: 128,
      published: true,
      tests: [
        { id: "sample", name: "Mau", input: "2 3\n", expectedOutput: "5", hidden: false },
        { id: "private", name: "An", input: "10 20\n", expectedOutput: "30", hidden: true },
      ],
      subtasks: [{ id: "all", nameVi: "Toan bo", points: 100, testCaseIds: ["sample", "private"] }],
      maxPoints: 100,
    };

    const denied = await fetch(`${url}/api/admin/problems`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer token-a" },
      body: JSON.stringify(problem),
    });
    expect(denied.status).toBe(403);

    const created = await fetch(`${url}/api/admin/problems`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer token-admin" },
      body: JSON.stringify(problem),
    });
    expect(created.status).toBe(201);
    const createdBody = (await created.json()) as {
      problem: { version: number; tests: unknown[] };
    };
    expect(createdBody.problem.version).toBe(1);
    // Admin projection may include full tests, including expected outputs.
    expect(createdBody.problem.tests).toHaveLength(2);

    const list = await fetch(`${url}/api/problems`);
    expect(list.status).toBe(200);
    const listText = await list.text();
    expect(listText).toContain("p-managed-sum");
    expect(listText).not.toContain("10 20");
    expect(listText).not.toContain("30");

    const detail = await fetch(`${url}/api/problems/p-managed-sum`);
    expect(detail.status).toBe(200);
    const detailText = await detail.text();
    expect(detailText).toContain("2 3");
    expect(detailText).not.toContain("10 20");

    const source = "#include <iostream>\nint main(){int a,b;if(std::cin>>a>>b) std::cout<<a+b;}\n";
    const submission = await submit(url, "token-a", {
      problemId: "p-managed-sum",
      language: "cpp17",
      source,
      request: cppRequest(source),
    });
    expect(submission.status).toBe(202);
    const createdSubmission = (await submission.json()) as { id: string };
    const finished = await waitForSubmission(url, createdSubmission.id, "token-a");
    expect(finished.status).toBe("DONE");
    expect(finished.verdict).toBe("AC");
    expect(finished.problemVersion).toBe(1);
    expect(finished.scorePercent).toBe(100);
    expect(finished.testResults).toHaveLength(2);

    // Editing tests bumps the problem version. New submissions use version 2, while
    // rejudging the old submission keeps the exact captured version 1 tests.
    const updated = await fetch(`${url}/api/admin/problems/p-managed-sum`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Authorization: "Bearer token-admin" },
      body: JSON.stringify({
        ...problem,
        tests: [
          { id: "sample", name: "Mau", input: "2 3\n", expectedOutput: "5", hidden: false },
          { id: "private", name: "An", input: "10 20\n", expectedOutput: "31", hidden: true },
        ],
      }),
    });
    expect(updated.status).toBe(200);
    expect(((await updated.json()) as { problem: { version: number } }).problem.version).toBe(2);

    const wrong = await submit(url, "token-a", {
      problemId: "p-managed-sum",
      language: "cpp17",
      source,
      request: cppRequest(source),
      clientRequestId: "managed-v2",
    });
    const wrongSubmission = (await wrong.json()) as { id: string };
    const wrongFinished = await waitForSubmission(url, wrongSubmission.id, "token-a");
    expect(wrongFinished.problemVersion).toBe(2);
    expect(wrongFinished.verdict).toBe("WA");

    const rejudge = await fetch(`${url}/api/submissions/${createdSubmission.id}/rejudge`, {
      method: "POST",
      headers: { Authorization: "Bearer token-admin" },
    });
    expect(rejudge.status).toBe(202);
    const rejudged = (await rejudge.json()) as { id: string; problemVersion: number };
    expect(rejudged.problemVersion).toBe(1);
    const rejudgedDone = await waitForSubmission(url, rejudged.id, "token-a");
    expect(rejudgedDone.verdict).toBe("AC");
  }, 60_000);
});

describe("server API", () => {
  it("reports health and applies CORS allow-list", async () => {
    const url = await listeningServer();
    const denied = await fetch(`${url}/api/health`, {
      headers: { Origin: "https://evil.example" },
    });
    expect(denied.headers.get("access-control-allow-origin")).toBeNull();
    const allowed = await fetch(`${url}/api/health`, {
      headers: { Origin: "http://localhost:5173" },
    });
    expect(allowed.headers.get("access-control-allow-origin")).toBe("http://localhost:5173");
    expect((await allowed.json()).lessonCount).toBeGreaterThan(10);
  });

  it("explains when no AI provider is configured", async () => {
    const url = await listeningServer();
    const response = await fetch(`${url}/api/tutor`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: [{ role: "user", content: "Xin chào" }] }),
    });
    expect(response.status).toBe(503);
    expect((await response.json()).error).toContain("AI provider");
  });

  it("sends only server-side keys to an OpenAI-compatible provider", async () => {
    const calls: Array<{ url: string; headers: Record<string, string> }> = [];
    const provider = createOpenAiCompatibleProvider({
      baseUrl: "https://provider.example/v1",
      apiKey: "server-secret",
      model: "test-model",
      fetchImpl: (async (input: RequestInfo | URL, init?: RequestInit) => {
        calls.push({ url: String(input), headers: init?.headers as Record<string, string> });
        return new Response(
          JSON.stringify({
            choices: [{ message: { content: "Đây là giải thích." } }],
            usage: { prompt_tokens: 10, completion_tokens: 5 },
          }),
          { status: 200 },
        );
      }) as unknown as typeof fetch,
    });
    const result = await provider.complete([{ role: "user", content: "Giải thích prefix sum" }]);
    expect(result.answer).toBe("Đây là giải thích.");
    expect(result.usage?.completionTokens).toBe(5);
    expect(calls[0]?.url).toContain("/chat/completions");
    expect(calls[0]?.headers.Authorization).toBe("Bearer server-secret");
  });

  it("accepts self-hosted sync operations through the shared wire contract", async () => {
    const pushes: Array<{ count: number; uid: string }> = [];
    const url = await listeningServer({
      syncStore: {
        async push(operations, uid) {
          pushes.push({ count: operations.length, uid });
          return { accepted: operations.map((operation) => operation.id), rejected: [] };
        },
        async pull(uid, since) {
          return { changes: [{ uid, since }], serverTime: "2026-01-01T00:00:00.000Z" };
        },
        async health() {
          return { ok: true, detail: "test" };
        },
      },
    });
    const operation = {
      id: "op_1",
      entityId: "n1",
      entityType: "note" as const,
      opType: "update" as const,
      payload: { title: "x" },
      policy: "versioned-conflict" as const,
      idempotencyKey: "n1:1:update",
      version: 1,
      createdAt: "2026-01-01T00:00:00.000Z",
      retryCount: 0,
      status: "pending" as const,
      lastError: null,
      nextAttemptAt: null,
    };
    const pushed = await fetch(`${url}/api/syncOutbox`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ operations: [operation], uid: "uid-1" }),
    });
    expect(pushed.status).toBe(200);
    expect((await pushed.json()).accepted).toEqual(["op_1"]);
    expect(pushes[0]).toEqual({ count: 1, uid: "uid-1" });

    const pulled = await fetch(`${url}/api/syncState?uid=uid-1&since=2026-01-01T00:00:00.000Z`);
    expect(pulled.status).toBe(200);
    expect((await pulled.json()).changes).toEqual([
      { uid: "uid-1", since: "2026-01-01T00:00:00.000Z" },
    ]);
  });

  it("rejects a UID mismatch on self-hosted sync", async () => {
    const verifier = {
      verify: async () => ({ uid: "uid-real", email: null }),
    } as unknown as FirebaseTokenVerifier;
    const url = await listeningServer({ verifier, syncStore: null });
    const response = await fetch(`${url}/api/syncOutbox`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer id-token" },
      body: JSON.stringify({ operations: [], uid: "uid-other" }),
    });
    expect(response.status).toBe(403);
    expect((await response.json()).error).toContain("UID");
  });

  it("explains when no self-hosted sync store is configured", async () => {
    const url = await listeningServer();
    const response = await fetch(`${url}/api/syncOutbox`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ operations: [], uid: "uid-1" }),
    });
    expect(response.status).toBe(503);
    expect((await response.json()).error).toContain("DATABASE_URL");
  });
});

describe("Firebase ID token verification", () => {
  const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const pem = publicKey.export({ type: "spki", format: "pem" });
  const now = Date.parse("2026-01-01T00:00:00.000Z");
  const fetchImpl = (async () =>
    new Response(JSON.stringify({ kid_1: pem }), {
      status: 200,
      headers: { "cache-control": "max-age=3600" },
    })) as unknown as typeof fetch;

  function token(payload: Record<string, unknown>): string {
    const header = base64url(JSON.stringify({ alg: "RS256", kid: "kid_1" }));
    const body = base64url(JSON.stringify(payload));
    const data = `${header}.${body}`;
    const signature = base64url(sign("RSA-SHA256", Buffer.from(data), privateKey));
    return `${data}.${signature}`;
  }

  const validPayload = {
    aud: "demo-cp",
    iss: "https://securetoken.google.com/demo-cp",
    sub: "uid-1",
    email: "student@example.com",
    exp: now / 1000 + 600,
    iat: now / 1000 - 10,
  };

  it("accepts a correctly signed token with matching audience", async () => {
    const verifier = new FirebaseTokenVerifier("demo-cp", fetchImpl, () => now);
    await expect(verifier.verify(token(validPayload))).resolves.toEqual({
      uid: "uid-1",
      email: "student@example.com",
    });
  });

  it("rejects expired tokens and tokens for another project", async () => {
    const verifier = new FirebaseTokenVerifier("demo-cp", fetchImpl, () => now);
    await expect(verifier.verify(token({ ...validPayload, exp: now / 1000 - 1 }))).rejects.toThrow(
      "hết hạn",
    );
    await expect(
      verifier.verify(token({ ...validPayload, aud: "another-project" })),
    ).rejects.toThrow("sai project");
  });
});

describe("admin RBAC and audit log", () => {
  it("rejects non-admin UID with 403 and allows admin UID to read overview and record audit", async () => {
    const verifier = {
      verify: async (t: string) => ({
        uid: t === "admin-token" ? "admin-1" : "user-2",
        email: null,
      }),
    } as unknown as FirebaseTokenVerifier;
    const url = await listeningServer({ verifier, adminUids: ["admin-1"] });

    const denied = await fetch(`${url}/api/admin/overview`, {
      headers: { Authorization: "Bearer user-token" },
    });
    expect(denied.status).toBe(403);

    const created = await fetch(`${url}/api/admin/audit`, {
      method: "POST",
      headers: { Authorization: "Bearer admin-token", "Content-Type": "application/json" },
      body: JSON.stringify({ action: "verify_curriculum", target: "all" }),
    });
    expect(created.status).toBe(201);
    const createdBody = await created.json();
    expect(createdBody.entry.actorUid).toBe("admin-1");

    const overview = await fetch(`${url}/api/admin/overview`, {
      headers: { Authorization: "Bearer admin-token" },
    });
    expect(overview.status).toBe(200);
    const overviewBody = await overview.json();
    expect(overviewBody.role).toBe("admin");
    expect(overviewBody.auditCount).toBeGreaterThanOrEqual(1);
  });
});
