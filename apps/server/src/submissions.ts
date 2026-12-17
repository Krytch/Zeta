import { createHash, randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import type {
  Diagnostic,
  ExecuteRequest,
  ExecuteResult,
  JudgeRunResult,
  OnlineSubmission,
  ScoringConfig,
  ScoringPolicy,
  SubmissionCompileOutput,
  SubmissionJudgeConfig,
  SubmissionListItem,
  SubmissionTestSummary,
  TestCase,
  Verdict,
} from "@platform/shared-types";
import { BUILTIN_PROBLEMS, subtasksForProblem } from "@platform/problems";
import type { InMemoryJudgeQueue, JudgeJobRecord } from "./queue.ts";
import { JudgeInputError, newExecutionId, normalizeLanguage } from "./judge.ts";
import { getLanguage } from "./language-registry.ts";

export interface StoredSubmission extends OnlineSubmission {
  queueSubmissionId?: string;
  clientRequestId?: string;
  /** Snapshot used by admin rejudge (same version/config policy). Never returned in list results. */
  judgeRequest?: ExecuteRequest;
  /** In-memory only; hidden testcases are never persisted to the JSON file or API responses. */
  tests?: readonly TestCase[];
  scoring?: ScoringConfig;
}

export interface CreateSubmissionInput {
  userId: string;
  problemId: string;
  problemVersion?: number;
  language: string;
  source: string;
  request: ExecuteRequest;
  /** Trusted server-side testcases only. */
  tests?: readonly TestCase[];
  scoring?: ScoringConfig;
  clientRequestId?: string;
  rejudgeOf?: string;
  /** Disable the short duplicate-request guard (used by rejudge). */
  allowDedupe?: boolean;
}

export interface SubmissionListFilter {
  userId?: string;
  problemId?: string;
  verdict?: string;
  language?: string;
  status?: string;
  limit?: number;
  offset?: number;
  sort?: "createdAt" | "durationMs" | "scorePercent";
  order?: "asc" | "desc";
}

export type SubmissionReportKind = "submission" | "testcase";

export interface SubmissionReport {
  id: string;
  submissionId: string;
  actorUid: string;
  kind: SubmissionReportKind;
  reason: string;
  status: "OPEN" | "RESOLVED";
  createdAt: string;
  resolvedAt?: string;
  resolvedBy?: string;
}

export interface SubmissionStoreOptions {
  /** JSON file used for durable, single-process persistence. Omit for in-memory only. */
  filePath?: string | null;
  judgeVersion?: string;
  isolation?: string;
  /** Short window in which identical accidental resubmits are collapsed. */
  dedupeWindowMs?: number;
  clock?: () => Date;
  /**
   * Resolves trusted tests/scoring for a problem revision after a restart (tests are never
   * persisted with submissions). Returns null when the revision is no longer available.
   */
  resolveTrustedProblem?: (
    problemId: string,
    version: number | undefined,
  ) => { tests: readonly TestCase[]; scoring: ScoringConfig } | null;
}

const MAX_SOURCE_CHARS = 200_000;
const DEFAULT_JUDGE_VERSION = "phase06-local-subprocess-v1";
const DEFAULT_DEDUPE_WINDOW_MS = 2_000;

function hashSource(input: string): string {
  return createHash("sha256").update(input).digest("hex").slice(0, 24);
}

function mapDiagnostics(diagnostics: readonly Diagnostic[] | undefined): readonly Diagnostic[] {
  return diagnostics ?? [];
}

function compileOutput(result: {
  ok: boolean;
  exitCode: number | null;
  stdout: string;
  stderr: string;
  durationMs: number;
  diagnostics?: readonly Diagnostic[];
}): SubmissionCompileOutput {
  return {
    ok: result.ok,
    exitCode: result.exitCode,
    stdout: result.stdout,
    stderr: result.stderr,
    durationMs: result.durationMs,
    diagnostics: mapDiagnostics(result.diagnostics),
  };
}

function isJudgeRunResult(value: ExecuteResult | JudgeRunResult): value is JudgeRunResult {
  return "results" in value && Array.isArray((value as JudgeRunResult).results);
}

function testSummaries(result: JudgeRunResult): SubmissionTestSummary[] {
  return result.results.map((test) => ({
    testCaseId: test.testCaseId,
    name: test.name,
    verdict: test.verdict,
    passed: test.passed,
    durationMs: test.durationMs,
    ...(test.memoryKb !== undefined ? { memoryKb: test.memoryKb } : {}),
    ...(test.message ? { message: test.message } : {}),
  }));
}

function verdictFromExecute(result: ExecuteResult): Verdict {
  if (!result.compile.ok) return "CE";
  if (!result.run) return "RE";
  if (result.run.cancelled) return "SKIPPED";
  if (result.run.timedOut) return "TLE";
  if (!result.run.ok) return "RE";
  return "AC";
}

function safeLanguage(raw: string): { id: string; family: "cpp" | "python" | "java" } {
  const normalized = normalizeLanguage(raw);
  const spec = getLanguage(normalized.id);
  if (!spec.enabled) throw new JudgeInputError(`Language ${spec.id} is disabled`);
  if (!spec.available) {
    throw new JudgeInputError(`Language runtime unavailable: ${spec.note ?? spec.id}`);
  }
  return { id: normalized.id, family: normalized.family };
}

export class SubmissionStore {
  private readonly byId = new Map<string, StoredSubmission>();
  private readonly byClientKey = new Map<string, string>(); // uid:key -> submission id
  private readonly byQueueId = new Map<string, string>();
  private readonly recentDedupe = new Map<string, { id: string; at: number }>();
  private readonly reports = new Map<string, SubmissionReport>();
  private readonly filePath: string | null;
  private readonly dedupeWindowMs: number;
  private readonly clock: () => Date;
  private readonly resolveTrustedProblem:
    | ((
        problemId: string,
        version: number | undefined,
      ) => { tests: readonly TestCase[]; scoring: ScoringConfig } | null)
    | undefined;
  private lastPersistenceError: string | undefined;
  readonly judgeVersion: string;
  readonly isolation: string;

  constructor(
    private readonly queue: InMemoryJudgeQueue,
    options: SubmissionStoreOptions = {},
  ) {
    this.filePath = options.filePath ?? null;
    this.dedupeWindowMs = options.dedupeWindowMs ?? DEFAULT_DEDUPE_WINDOW_MS;
    this.clock = options.clock ?? (() => new Date());
    this.resolveTrustedProblem = options.resolveTrustedProblem;
    this.judgeVersion = options.judgeVersion ?? DEFAULT_JUDGE_VERSION;
    this.isolation = options.isolation ?? "local-subprocess";
    this.queue.subscribe((record) => this.onQueueChange(record));
    this.load();
  }

  get persistenceError(): string | undefined {
    return this.lastPersistenceError;
  }

  create(input: CreateSubmissionInput): StoredSubmission {
    const key = input.clientRequestId?.trim();
    if (key) {
      const existingId = this.byClientKey.get(`${input.userId}:${key}`);
      if (existingId) {
        const existing = this.byId.get(existingId);
        if (existing) return this.materialize(existing);
      }
    }
    if (!input.source || input.source.length > MAX_SOURCE_CHARS) {
      throw new JudgeInputError(`source phai co 1..${MAX_SOURCE_CHARS} ky tu`);
    }
    if (!input.problemId) throw new JudgeInputError("problemId la bat buoc");

    const language = safeLanguage(input.language);
    const dedupeKey = `${input.userId}|${input.problemId}|${language.id}|${hashSource(input.source)}`;
    const now = this.clock().getTime();
    if (!key && input.allowDedupe !== false) {
      const recent = this.recentDedupe.get(dedupeKey);
      if (recent && now - recent.at < this.dedupeWindowMs) {
        const existing = this.byId.get(recent.id);
        if (existing) return this.materialize(existing);
      }
    }

    const timestamp = this.clock().toISOString();
    const id = randomUUID();
    const judgeRequest: ExecuteRequest = {
      ...input.request,
      executionId: input.request.executionId || newExecutionId(),
      // Judge dispatch keys off this field; keep Java distinct so it is never compiled as C++.
      language: language.family,
    };
    const queueRecord = this.queue.enqueue({
      request: judgeRequest,
      ...(input.tests && input.tests.length > 0 ? { tests: input.tests } : {}),
      ...(input.scoring ? { scoring: input.scoring } : {}),
      problemId: input.problemId,
      ...(key ? { clientRequestId: `${input.userId}:${key}` } : {}),
    });

    const config: SubmissionJudgeConfig = {
      judgeVersion: queueRecord.judgeVersion,
      languageId: language.id,
      isolation: queueRecord.isolation,
      timeoutMs: judgeRequest.timeoutMs,
      ...(judgeRequest.compileTimeoutMs !== undefined
        ? { compileTimeoutMs: judgeRequest.compileTimeoutMs }
        : {}),
      outputLimitBytes: judgeRequest.outputLimitBytes,
      ...(judgeRequest.memoryLimitMb !== undefined ? { memoryLimitMb: judgeRequest.memoryLimitMb } : {}),
      ...(input.scoring?.checker ? { checker: input.scoring.checker } : {}),
      ...(input.scoring?.policy ? { policy: input.scoring.policy as ScoringPolicy } : {}),
      toolchainPath: judgeRequest.toolchainPath,
      entryPath: judgeRequest.entryPath,
      args: [...judgeRequest.args],
    } as SubmissionJudgeConfig;

    const rec: StoredSubmission = {
      id,
      userId: input.userId,
      problemId: input.problemId,
      ...(input.problemVersion !== undefined ? { problemVersion: input.problemVersion } : {}),
      language: language.id,
      source: input.source,
      createdAt: timestamp,
      updatedAt: timestamp,
      verdict: "QUEUED",
      status: "QUEUED",
      judgeVersion: queueRecord.judgeVersion,
      judgeConfig: config,
      timeline: [{ status: "QUEUED", at: timestamp }],
      queueSubmissionId: queueRecord.id,
      ...(key ? { clientRequestId: key } : {}),
      judgeRequest,
      ...(input.tests && input.tests.length > 0 ? { tests: input.tests } : {}),
      ...(input.scoring ? { scoring: input.scoring } : {}),
      ...(input.rejudgeOf ? { rejudgeOf: input.rejudgeOf } : {}),
    };
    this.byId.set(id, rec);
    this.byQueueId.set(queueRecord.id, id);
    if (key) this.byClientKey.set(`${input.userId}:${key}`, id);
    if (!key) this.recentDedupe.set(dedupeKey, { id, at: now });
    this.persist();
    return this.materialize(rec);
  }

  get(id: string): StoredSubmission | null {
    const rec = this.byId.get(id);
    return rec ? this.materialize(rec) : null;
  }

  list(filter: SubmissionListFilter): { items: SubmissionListItem[]; total: number } {
    let items = [...this.byId.values()].map((record) => this.materialize(record));
    if (filter.userId) items = items.filter((record) => record.userId === filter.userId);
    if (filter.problemId) items = items.filter((record) => record.problemId === filter.problemId);
    if (filter.verdict) items = items.filter((record) => record.verdict === filter.verdict);
    if (filter.language) items = items.filter((record) => record.language === filter.language);
    if (filter.status) items = items.filter((record) => record.status === filter.status);
    const sort = filter.sort ?? "createdAt";
    const direction = filter.order === "asc" ? 1 : -1;
    items.sort((a, b) => {
      const left = sort === "durationMs" ? (a.durationMs ?? 0) : sort === "scorePercent" ? (a.scorePercent ?? 0) : Date.parse(a.createdAt);
      const right = sort === "durationMs" ? (b.durationMs ?? 0) : sort === "scorePercent" ? (b.scorePercent ?? 0) : Date.parse(b.createdAt);
      return (left - right) * direction;
    });
    const total = items.length;
    const offset = Math.max(0, filter.offset ?? 0);
    const limit = Math.min(100, Math.max(1, filter.limit ?? 20));
    const page = items.slice(offset, offset + limit).map((record) => this.toListItem(record));
    return { items: page, total };
  }

  /**
   * Admin rejudge policy: reuse the original problem version and the judge configuration
   * captured at submission time. Never silently switch to current toolchains/tests.
   */
  rejudge(id: string, actorUid: string): StoredSubmission {
    const original = this.byId.get(id);
    if (!original) throw new JudgeInputError("Submission not found");
    const language = safeLanguage(original.language);
    // Tests/scoring are intentionally not written to the JSON snapshot. Re-resolve the exact
    // judged problem revision through the server-owned catalog after a restart; fall back to
    // built-in problems only when no catalog resolution exists.
    const resolved =
      original.tests && original.scoring
        ? null
        : (this.resolveTrustedProblem?.(original.problemId, original.problemVersion) ?? null);
    const builtin = BUILTIN_PROBLEMS.find((problem) => problem.id === original.problemId);
    const tests = original.tests ?? resolved?.tests ?? builtin?.tests;
    const scoring =
      original.scoring ??
      resolved?.scoring ??
      (builtin ? { subtasks: subtasksForProblem(builtin), maxPoints: 100 } : undefined);
    const entryPath =
      original.judgeConfig?.entryPath ??
      (language.family === "python" ? "main.py" : language.family === "java" ? "Main.java" : "main.cpp");
    const baseRequest: ExecuteRequest =
      original.judgeRequest ??
      {
        executionId: newExecutionId(),
        projectId: original.problemId,
        toolchainPath:
          language.family === "python" ? "python" : language.family === "java" ? "javac" : "g++",
        standard: "c++17",
        args: [],
        sources: [{ path: entryPath, content: original.source }],
        entryPath,
        timeoutMs: original.judgeConfig?.timeoutMs ?? 5_000,
        ...(original.judgeConfig?.compileTimeoutMs !== undefined
          ? { compileTimeoutMs: original.judgeConfig.compileTimeoutMs }
          : {}),
        outputLimitBytes: original.judgeConfig?.outputLimitBytes ?? 65_536,
        stdin: "",
        language: language.family,
      };
    const created = this.create({
      userId: original.userId,
      problemId: original.problemId,
      ...(original.problemVersion !== undefined ? { problemVersion: original.problemVersion } : {}),
      language: original.language,
      source: original.source,
      request: { ...baseRequest, executionId: newExecutionId() },
      ...(tests ? { tests } : {}),
      ...(scoring ? { scoring } : {}),
      clientRequestId: `rejudge:${actorUid}:${id}:${randomUUID()}`,
      rejudgeOf: id,
      allowDedupe: false,
    });
    const rejudgeIds = new Set(original.rejudgeIds ?? []);
    rejudgeIds.add(created.id);
    original.rejudgeIds = [...rejudgeIds];
    original.updatedAt = this.clock().toISOString();
    original.timeline = [
      ...original.timeline,
      {
        status: original.status,
        at: original.updatedAt,
        note: `Rejudge ${created.id} boi ${actorUid}`,
      },
    ];
    this.persist();
    return this.materialize(created);
  }

  report(
    submissionId: string,
    actorUid: string,
    reason: string,
    kind: SubmissionReportKind = "submission",
  ): SubmissionReport {
    if (!this.byId.has(submissionId)) throw new JudgeInputError("Submission not found");
    const trimmed = reason.trim();
    if (!trimmed || trimmed.length > 2_000) {
      throw new JudgeInputError("Ly do bao cao phai co 1..2000 ky tu");
    }
    const report: SubmissionReport = {
      id: randomUUID(),
      submissionId,
      actorUid,
      kind,
      reason: trimmed,
      status: "OPEN",
      createdAt: this.clock().toISOString(),
    };
    this.reports.set(report.id, report);
    this.persist();
    return report;
  }

  listReports(filter: { status?: "OPEN" | "RESOLVED"; submissionId?: string } = {}): SubmissionReport[] {
    let items = [...this.reports.values()];
    if (filter.status) items = items.filter((report) => report.status === filter.status);
    if (filter.submissionId) {
      items = items.filter((report) => report.submissionId === filter.submissionId);
    }
    return items.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  }

  resolveReport(id: string, actorUid: string): SubmissionReport {
    const report = this.reports.get(id);
    if (!report) throw new JudgeInputError("Report not found");
    if (report.status === "RESOLVED") return report;
    report.status = "RESOLVED";
    report.resolvedAt = this.clock().toISOString();
    report.resolvedBy = actorUid;
    this.persist();
    return report;
  }

  /** Update a stored record from the latest queue state. */
  private onQueueChange(record: JudgeJobRecord): void {
    const id = this.byQueueId.get(record.id);
    if (!id) return; // queued before the submission record was registered
    const submission = this.byId.get(id);
    if (!submission) return;
    this.applyQueueState(submission, record);
    this.persist();
  }

  private applyQueueState(submission: StoredSubmission, record: JudgeJobRecord): void {
    const now = this.clock().toISOString();
    const previousStatus = submission.status;
    submission.status = record.status;
    submission.verdict = record.verdict ?? (record.status === "ERROR" ? "SE" : submission.verdict);
    submission.updatedAt = now;
    if (record.error) submission.error = record.error;
    if (previousStatus !== record.status) {
      submission.timeline = [
        ...submission.timeline,
        {
          status: record.status,
          at: now,
          ...(record.error ? { note: record.error } : {}),
        },
      ];
    }
    if (record.status === "DONE" && record.result) {
      if (isJudgeRunResult(record.result)) {
        const result = record.result;
        submission.verdict = result.verdict;
        submission.scorePercent = result.scorePercent;
        submission.score = result.scorePoints ?? result.passed;
        submission.maxScore = result.maxPoints ?? result.total;
        submission.durationMs = result.durationMs;
        submission.compileOutput = compileOutput(result.compile);
        submission.testResults = testSummaries(result);
        const memories = result.results
          .map((test) => test.memoryKb)
          .filter((value): value is number => value !== undefined);
        if (memories.length > 0) submission.memoryKb = Math.max(...memories);
      } else {
        const result = record.result;
        submission.verdict = verdictFromExecute(result);
        submission.scorePercent = submission.verdict === "AC" ? 100 : 0;
        submission.score = submission.verdict === "AC" ? 1 : 0;
        submission.maxScore = 1;
        submission.durationMs = result.compile.durationMs + (result.run?.durationMs ?? 0);
        submission.compileOutput = compileOutput(result.compile);
        submission.testResults = [
          {
            testCaseId: "run",
            name: "Run",
            verdict: submission.verdict,
            passed: submission.verdict === "AC",
            durationMs: result.run?.durationMs ?? 0,
            ...(result.run?.timedOut ? { message: "Vuot gioi han thoi gian" } : {}),
          },
        ];
      }
    }
  }

  /** Merge queue state without emitting a new persistence write (read path). */
  private materialize(record: StoredSubmission): StoredSubmission {
    if (!record.queueSubmissionId) return record;
    const queueRecord = this.queue.get(record.queueSubmissionId);
    if (queueRecord) this.applyQueueState(record, queueRecord);
    return record;
  }

  private toListItem(record: StoredSubmission): SubmissionListItem {
    return {
      id: record.id,
      userId: record.userId,
      problemId: record.problemId,
      ...(record.problemVersion !== undefined ? { problemVersion: record.problemVersion } : {}),
      language: record.language,
      createdAt: record.createdAt,
      ...(record.updatedAt ? { updatedAt: record.updatedAt } : {}),
      verdict: record.verdict,
      ...(record.score !== undefined ? { score: record.score } : {}),
      ...(record.maxScore !== undefined ? { maxScore: record.maxScore } : {}),
      ...(record.scorePercent !== undefined ? { scorePercent: record.scorePercent } : {}),
      ...(record.durationMs !== undefined ? { durationMs: record.durationMs } : {}),
      ...(record.memoryKb !== undefined ? { memoryKb: record.memoryKb } : {}),
      status: record.status,
      judgeVersion: record.judgeVersion,
      hasSource: record.source.length > 0,
      ...(record.rejudgeOf ? { rejudgeOf: record.rejudgeOf } : {}),
      ...(record.rejudgeIds ? { rejudgeIds: record.rejudgeIds } : {}),
    };
  }

  private load(): void {
    if (!this.filePath || !existsSync(this.filePath)) return;
    try {
      const raw = readFileSync(this.filePath, "utf8");
      const parsed = JSON.parse(raw) as
        | StoredSubmission[]
        | { submissions?: StoredSubmission[]; reports?: SubmissionReport[] };
      const submissions = Array.isArray(parsed) ? parsed : (parsed.submissions ?? []);
      const reports = Array.isArray(parsed) ? [] : (parsed.reports ?? []);
      let repaired = false;
      for (const record of submissions) {
        if (!record?.id) continue;
        const runtime: StoredSubmission = {
          ...record,
          timeline: Array.isArray(record.timeline) ? record.timeline : [],
          judgeVersion: record.judgeVersion ?? this.judgeVersion,
        };
        // A crashed/restarted process cannot resume an in-memory queue job.
        if (runtime.status === "QUEUED" || runtime.status === "RUNNING") {
          runtime.status = "ERROR";
          runtime.verdict = "SE";
          runtime.error = "Worker stopped before completion (server restart or crash)";
          runtime.updatedAt = this.clock().toISOString();
          runtime.timeline = [
            ...runtime.timeline,
            { status: "ERROR", at: runtime.updatedAt, note: runtime.error },
          ];
          repaired = true;
        }
        this.byId.set(runtime.id, runtime);
        if (runtime.queueSubmissionId) this.byQueueId.set(runtime.queueSubmissionId, runtime.id);
        if (runtime.clientRequestId) {
          this.byClientKey.set(`${runtime.userId}:${runtime.clientRequestId}`, runtime.id);
        }
      }
      for (const report of reports) {
        if (report?.id) this.reports.set(report.id, report);
      }
      if (repaired) this.persist();
    } catch (error) {
      this.lastPersistenceError = error instanceof Error ? error.message : String(error);
    }
  }

  private persist(): void {
    if (!this.filePath) return;
    try {
      mkdirSync(path.dirname(this.filePath), { recursive: true });
      const submissions = [...this.byId.values()].map((record) => {
        const safe: Record<string, unknown> = { ...record };
        delete safe.tests;
        delete safe.scoring;
        return safe;
      });
      const payload = {
        version: 1,
        submissions,
        reports: [...this.reports.values()],
      };
      const temporary = `${this.filePath}.tmp`;
      writeFileSync(temporary, JSON.stringify(payload, null, 2), "utf8");
      renameSync(temporary, this.filePath);
      this.lastPersistenceError = undefined;
    } catch (error) {
      // Judging must continue even if the durable store is unavailable; surface the error.
      this.lastPersistenceError = error instanceof Error ? error.message : String(error);
    }
  }
}
