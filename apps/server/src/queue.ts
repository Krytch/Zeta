import { randomUUID } from "node:crypto";
import {
  buildJudgeTestResult,
  scoreJudgeResults,
  verdictFromRun,
} from "@platform/core";
import type {
  ExecuteRequest,
  ExecuteResult,
  JudgeRunResult,
  ProblemSubtask,
  ScoringConfig,
  ScoringPolicy,
  SubmissionStatus,
  TestCase,
  Verdict,
} from "@platform/shared-types";
import { getLanguage, resolveLanguages, type ResolvedLanguage } from "./language-registry.ts";
import { JudgeInputError, executeBatchRemote, executeRemote, normalizeLanguage } from "./judge.ts";

export interface JudgeJobRecord {
  id: string;
  problemId?: string;
  languageId: string;
  status: SubmissionStatus;
  createdAt: string;
  startedAt?: string;
  finishedAt?: string;
  verdict?: Verdict;
  result?: ExecuteResult | JudgeRunResult;
  error?: string;
  /** Opaque worker id for observability. */
  workerId?: string;
  judgeVersion: string;
  isolation: string;
  attempts: number;
  maxAttempts: number;
}

export interface SubmissionRequest {
  request: ExecuteRequest;
  /** Server-side testcases only; never accept expected outputs from an untrusted client. */
  tests?: readonly TestCase[];
  scoring?: ScoringConfig;
  problemId?: string;
  /** Optional idempotency key from caller. */
  clientRequestId?: string;
}

type Job = {
  id: string;
  key: string;
  language: ResolvedLanguage;
  payload: SubmissionRequest;
};

export interface QueueOptions {
  maxConcurrency?: number;
  maxQueue?: number;
  pollMs?: number;
  judgeVersion?: string;
  isolation?: string;
  /** Called whenever a record status/result changes (persistence/audit hook). */
  onChange?: (record: JudgeJobRecord) => void;
}

const DEFAULT_JUDGE_VERSION = "phase06-local-subprocess-v1";
const MAX_TEST_CASES = 200;
const MAX_TEST_BYTES = 2_000_000;

function validateTests(tests: readonly TestCase[] | undefined): void {
  if (!tests) return;
  if (tests.length > MAX_TEST_CASES) throw new JudgeInputError(`Toi da ${MAX_TEST_CASES} test moi lan cham`);
  let bytes = 0;
  for (const test of tests) {
    if (typeof test.id !== "string" || !test.id) throw new JudgeInputError("TestCase thieu id");
    if (typeof test.input !== "string" || typeof test.expectedOutput !== "string") {
      throw new JudgeInputError(`TestCase ${test.id} thieu input/expectedOutput`);
    }
    bytes += test.input.length + test.expectedOutput.length;
    if (bytes > MAX_TEST_BYTES) throw new JudgeInputError("Tong test vuot qua gioi han 2 MB");
  }
}

function resolveLanguageForRequest(request: ExecuteRequest): ResolvedLanguage {
  const normalized = normalizeLanguage(request.language);
  const language = getLanguage(normalized.id);
  if (!language.enabled) throw new JudgeInputError(`Language ${language.id} is disabled`);
  if (!language.available) {
    throw new JudgeInputError(`Language runtime unavailable: ${language.note ?? language.id}`);
  }
  return language;
}

export class InMemoryJudgeQueue {
  private readonly jobs: Job[] = [];
  private readonly records = new Map<string, JudgeJobRecord>();
  private readonly keys = new Map<string, string>(); // idempotency key -> submission id
  private active = 0;
  private timer: NodeJS.Timeout | null = null;
  private stopped = false;
  private readonly workerId = `worker-${process.pid}`;
  private readonly startedAt = new Date().toISOString();
  private readonly maxConcurrency: number;
  private readonly maxQueue: number;
  private readonly pollMs: number;
  private readonly judgeVersion: string;
  private readonly isolation: string;
  private readonly onChange?: (record: JudgeJobRecord) => void;
  private readonly listeners = new Set<(record: JudgeJobRecord) => void>();
  private lastError?: string;

  constructor(opts: QueueOptions = {}) {
    this.maxConcurrency = opts.maxConcurrency ?? 1;
    this.maxQueue = opts.maxQueue ?? 100;
    this.pollMs = opts.pollMs ?? 25;
    this.judgeVersion = opts.judgeVersion ?? DEFAULT_JUDGE_VERSION;
    this.isolation = opts.isolation ?? "local-subprocess";
    if (opts.onChange) this.onChange = opts.onChange;
  }

  start(): void {
    if (this.timer || this.stopped) return;
    this.timer = setInterval(() => void this.tick(), this.pollMs);
    this.timer.unref?.();
  }

  stop(): void {
    this.stopped = true;
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  health() {
    return {
      ok: !this.stopped,
      workerId: this.workerId,
      workerVersion: this.judgeVersion,
      isolation: this.isolation,
      startedAt: this.startedAt,
      active: this.active,
      queued: this.jobs.length,
      records: this.records.size,
      maxConcurrency: this.maxConcurrency,
      maxQueue: this.maxQueue,
      ...(this.lastError ? { lastError: this.lastError } : {}),
      languages: resolveLanguages(),
    };
  }

  get(id: string): JudgeJobRecord | null {
    return this.records.get(id) ?? null;
  }

  list(filter: { status?: SubmissionStatus; limit?: number; offset?: number } = {}): {
    items: JudgeJobRecord[];
    total: number;
  } {
    let items = [...this.records.values()];
    if (filter.status) items = items.filter((record) => record.status === filter.status);
    items.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
    const total = items.length;
    const offset = Math.max(0, filter.offset ?? 0);
    const limit = Math.min(100, Math.max(1, filter.limit ?? 20));
    return { items: items.slice(offset, offset + limit), total };
  }

  /** Observe record changes for persistence/audit. Returns an unsubscribe function. */
  subscribe(listener: (record: JudgeJobRecord) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  enqueue(payload: SubmissionRequest): JudgeJobRecord {
    if (this.stopped) throw new JudgeInputError("Judge queue is stopped");
    const key = payload.clientRequestId?.trim() || "";
    if (key) {
      const existing = this.keys.get(key);
      if (existing) {
        const rec = this.records.get(existing);
        if (rec) return rec;
      }
    }
    if (this.jobs.length >= this.maxQueue) throw new JudgeInputError("Judge queue is full");
    validateTests(payload.tests);
    const language = resolveLanguageForRequest(payload.request);
    const id = randomUUID();
    const now = new Date().toISOString();
    const rec: JudgeJobRecord = {
      id,
      ...(payload.problemId ? { problemId: payload.problemId } : {}),
      languageId: language.id,
      status: "QUEUED",
      createdAt: now,
      judgeVersion: this.judgeVersion,
      isolation: this.isolation,
      attempts: 0,
      maxAttempts: 1,
    };
    this.records.set(id, rec);
    if (key) this.keys.set(key, id);
    this.jobs.push({ id, key, language, payload });
    this.emit(rec);
    this.start();
    void this.tick();
    return rec;
  }

  private emit(record: JudgeJobRecord): void {
    try {
      this.onChange?.(record);
    } catch (error) {
      // A persistence/audit hook must never break judging.
      this.lastError = error instanceof Error ? error.message : String(error);
    }
    for (const listener of this.listeners) {
      try {
        listener(record);
      } catch (error) {
        this.lastError = error instanceof Error ? error.message : String(error);
      }
    }
  }

  private async tick(): Promise<void> {
    if (this.stopped) return;
    while (this.active < this.maxConcurrency && this.jobs.length > 0) {
      const job = this.jobs.shift()!;
      this.active++;
      void this.runJob(job).finally(() => {
        this.active--;
        void this.tick();
      });
    }
  }

  private async runJob(job: Job): Promise<void> {
    const rec = this.records.get(job.id);
    if (!rec) return;
    rec.status = "RUNNING";
    rec.startedAt = new Date().toISOString();
    rec.workerId = this.workerId;
    rec.attempts++;
    this.emit(rec);
    try {
      const tests = job.payload.tests;
      if (tests && tests.length > 0) {
        const { compile, runs } = await executeBatchRemote(
          job.payload.request,
          tests.map((test) => ({ id: test.id, input: test.input })),
        );
        const results = runs.map(({ testCaseId, run }) => {
          const test = tests.find((candidate) => candidate.id === testCaseId);
          if (!test) throw new Error(`Missing testcase ${testCaseId}`);
          return {
            ...buildJudgeTestResult(test, compile, run),
            weight: test.weight ?? 1,
          };
        });
        const summary = scoreJudgeResults(
          compile,
          results,
          job.payload.scoring?.subtasks as readonly ProblemSubtask[] | undefined,
          {
            ...(job.payload.scoring?.policy
              ? { policy: job.payload.scoring.policy as ScoringPolicy }
              : {}),
            ...(job.payload.scoring?.maxPoints !== undefined
              ? { maxPoints: job.payload.scoring.maxPoints }
              : {}),
          },
        );
        rec.result = summary;
        rec.verdict = summary.verdict;
      } else {
        const result = await executeRemote(job.payload.request);
        rec.result = result;
        rec.verdict = verdictFromRun({ compile: result.compile, run: result.run });
      }
      rec.status = "DONE";
      rec.finishedAt = new Date().toISOString();
    } catch (err) {
      rec.status = "ERROR";
      rec.error = err instanceof Error ? err.message : String(err);
      rec.verdict = "SE";
      rec.finishedAt = new Date().toISOString();
      this.lastError = rec.error;
      // Do NOT blindly retry: execution may be non-idempotent/side-effectful.
    }
    this.emit(rec);
  }
}
