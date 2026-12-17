import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import type {
  CompileResult,
  Diagnostic,
  ExecuteRequest,
  ExecuteResult,
  ExecutionResult,
} from "@platform/shared-types";

interface ProcessOutcome {
  exitCode: number | null;
  stdout: string;
  stderr: string;
  timedOut: boolean;
  killed: boolean;
  truncated: boolean;
  durationMs: number;
}

/** Bad client input must not be reported as a server failure. */
export class JudgeInputError extends Error {}

function killProcessTree(pid: number): void {
  if (process.platform === "win32") {
    const killer = spawn("taskkill", ["/PID", String(pid), "/T", "/F"], { stdio: "ignore" });
    killer.on("error", () => {});
    return;
  }
  try {
    process.kill(-pid, "SIGKILL");
  } catch {
    try {
      process.kill(pid, "SIGKILL");
    } catch {
      // already gone
    }
  }
}

async function runProcess(input: {
  command: string;
  args: readonly string[];
  cwd: string;
  stdin: string;
  timeoutMs: number;
  outputLimitBytes: number;
}): Promise<ProcessOutcome> {
  const started = Date.now();
  return new Promise((resolve, reject) => {
    const child = spawn(input.command, [...input.args], {
      cwd: input.cwd,
      stdio: ["pipe", "pipe", "pipe"],
      windowsHide: true,
      detached: process.platform !== "win32",
    });
    let stdout = "";
    let stderr = "";
    let truncated = false;
    let timedOut = false;
    let killed = false;
    let finished = false;

    const finish = (exitCode: number | null): void => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      resolve({
        exitCode,
        stdout,
        stderr,
        timedOut,
        killed,
        truncated,
        durationMs: Date.now() - started,
      });
    };

    const append = (chunk: Buffer, target: "stdout" | "stderr"): void => {
      const text = chunk.toString("utf8");
      const remaining = input.outputLimitBytes - (stdout.length + stderr.length);
      if (remaining <= 0) {
        truncated = true;
        if (child.pid) {
          killed = true;
          killProcessTree(child.pid);
        }
        return;
      }
      const slice = text.slice(0, remaining);
      if (target === "stdout") stdout += slice;
      else stderr += slice;
      if (slice.length < text.length) {
        truncated = true;
        if (child.pid) {
          killed = true;
          killProcessTree(child.pid);
        }
      }
    };

    child.stdout?.on("data", (chunk: Buffer) => append(chunk, "stdout"));
    child.stderr?.on("data", (chunk: Buffer) => append(chunk, "stderr"));
    child.on("error", reject);
    child.on("close", (code) => finish(code));

    if (input.stdin) child.stdin?.write(input.stdin);
    child.stdin?.end();

    const timer = setTimeout(() => {
      timedOut = true;
      if (child.pid) killProcessTree(child.pid);
    }, input.timeoutMs);
  });
}

export function parseDiagnostics(raw: string): Diagnostic[] {
  const results: Diagnostic[] = [];
  const pattern = /^(.*?):(\d+):(\d+):\s*(fatal error|error|warning|note|info):\s*(.*)$/gm;
  for (const match of raw.matchAll(pattern)) {
    const kind = match[4] ?? "error";
    const severity =
      kind === "note" || kind === "info" ? kind : kind === "warning" ? "warning" : "error";
    results.push({
      severity,
      file: match[1] ?? "",
      line: Number(match[2] ?? "1"),
      column: Number(match[3] ?? "1"),
      message: match[5] ?? "",
      raw: match[0] ?? "",
    });
  }
  return results;
}

function isSafeRelativePath(value: string): boolean {
  const normalized = path.normalize(value);
  return !path.isAbsolute(value) && !normalized.startsWith("..") && normalized.length > 0;
}

export function parsePythonDiagnostics(stderr: string): Diagnostic[] {
  const results: Diagnostic[] = [];
  let lastFile = "main.py";
  let lastLine = 0;
  for (const line of stderr.split(/\r?\n/)) {
    const m = line.match(/File "(.+?)", line (\d+)/);
    if (m) {
      lastFile = m[1] ?? lastFile;
      lastLine = Number(m[2] ?? "0");
      continue;
    }
    if (/Error|Exception/.test(line.trim())) {
      results.push({ severity: "error", file: lastFile, line: lastLine, column: 1, message: line.trim(), raw: line.trim() });
    }
  }
  if (results.length === 0 && stderr.trim()) {
    const msg = stderr.trim().split(/\r?\n/).pop() ?? "Python error";
    results.push({ severity: "error", file: "main.py", line: 0, column: 0, message: msg, raw: msg });
  }
  return results;
}

export function parseJavaDiagnostics(stderr: string): Diagnostic[] {
  const results: Diagnostic[] = [];
  const pattern = /^(.*?):(\d+):\s*(error|warning):\s*(.*)$/gm;
  for (const match of stderr.matchAll(pattern)) {
    results.push({
      severity: match[3] === "warning" ? "warning" : "error",
      file: match[1] ?? "Main.java",
      line: Number(match[2] ?? "1"),
      column: 1,
      message: match[4] ?? "",
      raw: match[0] ?? "",
    });
  }
  if (results.length === 0 && stderr.trim()) {
    const msg = stderr.trim().split(/\r?\n/).find((l) => l.includes("error")) ?? stderr.trim().split(/\r?\n/).pop() ?? "Java error";
    results.push({ severity: "error", file: "Main.java", line: 0, column: 0, message: msg, raw: msg });
  }
  return results;
}

export type JudgeLanguageFamily = "cpp" | "python" | "java";
export function normalizeLanguage(raw: unknown): { family: JudgeLanguageFamily; id: string } {
  const v = String(raw ?? "cpp").trim().toLowerCase();
  if (v === "cpp" || v === "cpp17" || v === "c++17") return { family: "cpp", id: "cpp17" };
  if (v === "cpp20" || v === "c++20") return { family: "cpp", id: "cpp20" };
  if (v === "python" || v === "python3") return { family: "python", id: "python3" };
  if (v === "java") return { family: "java", id: "java" };
  throw new JudgeInputError("Ngon ngu khong duoc ho tro (ho tro: cpp17, cpp20, python3, java)");
}

export function validateRequest(request: ExecuteRequest): { family: JudgeLanguageFamily; id: string } {
  if (!Array.isArray(request.sources) || request.sources.length === 0 || request.sources.length > 32) {
    throw new JudgeInputError("Sources phai co tu 1 den 32 file");
  }
  const totalBytes = request.sources.reduce((sum, source) => sum + source.content.length, 0);
  if (totalBytes > 2_000_000) throw new JudgeInputError("Tong source vuot qua gioi han 2 MB");
  const lang = normalizeLanguage((request as ExecuteRequest & { language?: string }).language);
  if (!request.sources.some((source) => source.path === request.entryPath)) {
    throw new JudgeInputError("entryPath khong khop voi source file nao");
  }
  if (lang.family === "cpp" && (!request.toolchainPath || !request.toolchainPath.trim())) {
    throw new JudgeInputError("Thieu duong dan compiler (toolchainPath)");
  }
  if (lang.family === "python" && !/\.py$/i.test(request.entryPath)) {
    throw new JudgeInputError("File Python phai co duoi .py");
  }
  if (lang.family === "java" && !/\.java$/i.test(request.entryPath)) {
    throw new JudgeInputError("File Java phai co duoi .java (entry point)");
  }
  if (request.args.length > 64 || request.args.some((arg) => arg.length > 1024)) {
    throw new JudgeInputError("Compiler args khong hop le");
  }
  if (lang.family !== "cpp" && request.args.length > 0) {
    throw new JudgeInputError("Chi C++ moi dung compiler args");
  }
  if (request.timeoutMs <= 0 || request.timeoutMs > 60_000) {
    throw new JudgeInputError("timeoutMs phai nam trong khoang 1..60000");
  }
  if (request.outputLimitBytes <= 0 || request.outputLimitBytes > 1_048_576) {
    throw new JudgeInputError("outputLimitBytes phai nam trong khoang 1..1048576");
  }
  return lang;
}

interface PreparedProgram {
  compile: CompileResult;
  /** Null when compilation failed; otherwise runs the compiled program with the given stdin. */
  run: ((stdin: string) => Promise<ExecutionResult>) | null;
}

function toExecutionResult(outcome: ProcessOutcome): ExecutionResult {
  return {
    ok: outcome.exitCode === 0 && !outcome.timedOut && !outcome.killed,
    exitCode: outcome.exitCode,
    stdout: outcome.stdout,
    stderr: outcome.stderr,
    durationMs: outcome.durationMs,
    timedOut: outcome.timedOut,
    cancelled: false,
    truncated: outcome.truncated,
  };
}

async function prepareProgram(
  request: ExecuteRequest,
  directory: string,
  lang: { family: JudgeLanguageFamily; id: string },
  executable: string,
): Promise<PreparedProgram> {
  if (lang.family === "python") {
    const entry = path.resolve(directory, request.entryPath);
    const syntax = await runProcess({
      command: request.toolchainPath,
      args: ["-I", "-m", "py_compile", entry],
      cwd: directory,
      stdin: "",
      timeoutMs: Math.min(request.compileTimeoutMs ?? 10_000, 10_000),
      outputLimitBytes: request.outputLimitBytes,
    });
    const compile: CompileResult = {
      ok: syntax.exitCode === 0 && !syntax.timedOut && !syntax.killed,
      exitCode: syntax.exitCode,
      stdout: syntax.stdout,
      stderr: syntax.stderr,
      diagnostics: parsePythonDiagnostics(syntax.stderr),
      durationMs: syntax.durationMs,
      timedOut: syntax.timedOut,
      cancelled: false,
      truncated: syntax.truncated,
      cacheHit: false,
    };
    if (!compile.ok) return { compile, run: null };
    return {
      compile,
      run: async (stdin) =>
        toExecutionResult(
          await runProcess({
            command: request.toolchainPath,
            args: ["-I", entry],
            cwd: directory,
            stdin,
            timeoutMs: request.timeoutMs,
            outputLimitBytes: request.outputLimitBytes,
          }),
        ),
    };
  }

  if (lang.family === "java") {
    const entry = path.resolve(directory, request.entryPath);
    const javac = request.toolchainPath?.trim() || "javac";
    const compilation = await runProcess({
      command: javac,
      args: ["-d", directory, entry],
      cwd: directory,
      stdin: "",
      timeoutMs: request.compileTimeoutMs ?? 30_000,
      outputLimitBytes: request.outputLimitBytes,
    });
    const mainClass = path.basename(request.entryPath, ".java");
    const classFile = path.join(directory, `${mainClass}.class`);
    const compile: CompileResult = {
      ok: compilation.exitCode === 0 && !compilation.timedOut && !compilation.killed && existsSync(classFile),
      exitCode: compilation.exitCode,
      stdout: compilation.stdout,
      stderr: compilation.stderr,
      diagnostics: parseJavaDiagnostics(compilation.stderr),
      durationMs: compilation.durationMs,
      timedOut: compilation.timedOut,
      cancelled: false,
      truncated: compilation.truncated,
      cacheHit: false,
    };
    if (!compile.ok) return { compile, run: null };
    // Run using `java` next to javac when a full path is provided; else plain java.
    const javaBin = javac.replace(/javac(\.exe)?$/i, "java$1");
    return {
      compile,
      run: async (stdin) =>
        toExecutionResult(
          await runProcess({
            command: javaBin,
            args: ["-cp", directory, mainClass],
            cwd: directory,
            stdin,
            timeoutMs: request.timeoutMs,
            outputLimitBytes: request.outputLimitBytes,
          }),
        ),
    };
  }

  // C++ (cpp17/cpp20 share the same compiler path; standard comes from args/profile).
  const compilation = await runProcess({
    command: request.toolchainPath,
    args: [...request.args, request.entryPath, "-o", executable],
    cwd: directory,
    stdin: "",
    timeoutMs: request.compileTimeoutMs ?? 30_000,
    outputLimitBytes: request.outputLimitBytes,
  });
  const compiled = existsSync(executable);
  const compile: CompileResult = {
    ok: compilation.exitCode === 0 && !compilation.timedOut && !compilation.killed && compiled,
    exitCode: compilation.exitCode,
    stdout: compilation.stdout,
    stderr: compilation.stderr,
    diagnostics: parseDiagnostics(compilation.stderr),
    durationMs: compilation.durationMs,
    timedOut: compilation.timedOut,
    cancelled: false,
    truncated: compilation.truncated,
    cacheHit: false,
  };
  if (!compile.ok) return { compile, run: null };
  return {
    compile,
    run: async (stdin) =>
      toExecutionResult(
        await runProcess({
          command: executable,
          args: [],
          cwd: directory,
          stdin,
          timeoutMs: request.timeoutMs,
          outputLimitBytes: request.outputLimitBytes,
        }),
      ),
  };
}

async function withJudgeWorkspace<T>(
  request: ExecuteRequest,
  action: (
    directory: string,
    lang: { family: JudgeLanguageFamily; id: string },
    executable: string,
  ) => Promise<T>,
): Promise<T> {
  const lang = validateRequest(request);
  if (
    !isSafeRelativePath(request.entryPath) ||
    request.sources.some((source) => !isSafeRelativePath(source.path))
  ) {
    throw new JudgeInputError("Duong dan source khong duoc la absolute hoac di ra ngoai thu muc chay.");
  }
  const directory = await mkdtemp(path.join(tmpdir(), "cp-learning-judge-"));
  const executable = path.join(directory, process.platform === "win32" ? "program.exe" : "program");
  try {
    for (const source of request.sources) {
      const target = path.resolve(directory, source.path);
      await mkdir(path.dirname(target), { recursive: true });
      await writeFile(target, source.content, "utf8");
    }
    return await action(directory, lang, executable);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

/**
 * Educational local-subprocess executor. NOT a multi-tenant security sandbox.
 * It enforces timeout/output limits and temp-dir cleanup, but runs with the server
 * account's OS privileges. Real isolation requires a verified container/nsjail runtime
 * (configure via JUDGE_ISOLATION) and must not be claimed without verification.
 */
export async function executeRemote(request: ExecuteRequest): Promise<ExecuteResult> {
  return withJudgeWorkspace(request, async (directory, lang, executable) => {
    const prepared = await prepareProgram(request, directory, lang, executable);
    if (!prepared.run) return { compile: prepared.compile, run: null };
    return { compile: prepared.compile, run: await prepared.run(request.stdin) };
  });
}

export interface BatchTestInput {
  id: string;
  input: string;
}

export interface BatchExecutionResult {
  compile: CompileResult;
  runs: Array<{ testCaseId: string; run: ExecutionResult | null }>;
}

/**
 * Compile once, then run the same program for each testcase. This is the trusted
 * backend path used by the submission queue; hidden inputs never leave the server.
 */
export async function executeBatchRemote(
  request: ExecuteRequest,
  tests: readonly BatchTestInput[],
): Promise<BatchExecutionResult> {
  return withJudgeWorkspace(request, async (directory, lang, executable) => {
    const prepared = await prepareProgram(request, directory, lang, executable);
    if (!prepared.run) {
      return {
        compile: prepared.compile,
        runs: tests.map((test) => ({ testCaseId: test.id, run: null })),
      };
    }
    const runs: BatchExecutionResult["runs"] = [];
    for (const test of tests) {
      runs.push({ testCaseId: test.id, run: await prepared.run(test.input) });
    }
    return { compile: prepared.compile, runs };
  });
}

export function newExecutionId(): string {
  return `remote_${randomUUID().replaceAll("-", "")}`;
}
