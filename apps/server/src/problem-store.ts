import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import {
  BUILTIN_PROBLEMS,
  subtasksForProblem,
  subtasksForTests,
  type ProblemSubtaskDef,
} from "@platform/problems";
import type {
  OfficialProblemDetail,
  OfficialProblemSummary,
  ProblemDifficultyLevel,
  ProblemSample,
  ProblemSubtask,
  ScoringConfig,
  ScoringPolicy,
  TestCase,
} from "@platform/shared-types";

/** Validation/conflict errors that the HTTP layer maps to 400/409 without leaking internals. */
export class ProblemStoreError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "ProblemStoreError";
    this.status = status;
  }
}

export interface StoredProblem {
  id: string;
  version: number;
  titleVi: string;
  statementVi: string;
  inputVi: string;
  outputVi: string;
  difficulty: ProblemDifficultyLevel;
  tags: string[];
  timeLimitMs: number;
  memoryLimitMb: number;
  published: boolean;
  /** Server-owned tests. `hidden === false` marks a sample; everything else stays private. */
  tests: TestCase[];
  scoring: Required<Pick<ScoringConfig, "subtasks" | "maxPoints">> & {
    policy?: ScoringPolicy;
    checker?: string;
  };
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  updatedBy: string;
}

export interface JudgingProblem {
  problemId: string;
  version: number;
  tests: readonly TestCase[];
  scoring: ScoringConfig;
}

export interface ProblemStoreOptions {
  filePath?: string;
  clock?: () => Date;
  /** How many past revisions per problem are kept for rejudge/version lookups. */
  maxHistory?: number;
}

const ID_PATTERN = /^[a-z0-9][a-z0-9-]{2,63}$/;
const TEST_ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;
const DIFFICULTIES: readonly ProblemDifficultyLevel[] = ["starter", "easy", "medium", "hard"];
const POLICIES: readonly ScoringPolicy[] = ["all-or-nothing", "proportional"];
const MAX_TESTS = 100;
const MAX_TEST_BYTES = 1_048_576;
const MAX_TOTAL_TEST_BYTES = 5_242_880;
const DEFAULT_MAX_HISTORY = 50;

function fail(message: string, status = 400): never {
  throw new ProblemStoreError(status, message);
}

function readString(value: unknown, field: string, min: number, max: number): string {
  if (typeof value !== "string") fail(`${field} phai la chuoi`);
  if (value.length < min) fail(`${field} qua ngan`);
  if (value.length > max) fail(`${field} qua dai`);
  return value;
}

function readInteger(value: unknown, field: string, min: number, max: number): number {
  if (typeof value !== "number" || !Number.isInteger(value)) fail(`${field} phai la so nguyen`);
  if (value < min || value > max) fail(`${field} phai trong khoang ${min}..${max}`);
  return value;
}

function readBoolean(value: unknown, field: string): boolean {
  if (typeof value !== "boolean") fail(`${field} phai la boolean`);
  return value;
}

function readTags(value: unknown): string[] {
  if (!Array.isArray(value) || value.length > 20) fail("tags phai la mang toi da 20 phan tu");
  const tags: string[] = [];
  for (const tag of value) {
    const text = readString(tag, "tags[]", 1, 40).trim();
    if (text && !tags.includes(text)) tags.push(text);
  }
  return tags;
}

function readTests(value: unknown): TestCase[] {
  if (!Array.isArray(value) || value.length === 0 || value.length > MAX_TESTS) {
    fail(`tests phai co 1..${MAX_TESTS} phan tu`);
  }
  const seen = new Set<string>();
  const tests: TestCase[] = [];
  let totalBytes = 0;
  for (const raw of value) {
    if (typeof raw !== "object" || raw === null) fail("tests[] phai la object");
    const entry = raw as Record<string, unknown>;
    const id = readString(entry.id, "tests[].id", 1, 64);
    if (!TEST_ID_PATTERN.test(id)) fail("tests[].id chi gom chu, so, '_' hoac '-'");
    if (seen.has(id)) fail(`tests[].id trung lap: ${id}`, 409);
    seen.add(id);
    const name = readString(entry.name ?? id, "tests[].name", 0, 120);
    const input = readString(entry.input, "tests[].input", 0, MAX_TEST_BYTES);
    const expectedOutput = readString(entry.expectedOutput, "tests[].expectedOutput", 0, MAX_TEST_BYTES);
    totalBytes += input.length + expectedOutput.length;
    if (totalBytes > MAX_TOTAL_TEST_BYTES) fail("Tong dung luong tests vuot qua 5 MB");
    const test: TestCase = {
      id,
      name,
      input,
      expectedOutput,
      // Safe default: only an explicit `hidden: false` exposes a sample.
      hidden: entry.hidden !== false,
    };
    if (entry.weight !== undefined) test.weight = readInteger(entry.weight, "tests[].weight", 1, 1_000);
    if (entry.subtaskId !== undefined) {
      test.subtaskId = readString(entry.subtaskId, "tests[].subtaskId", 1, 64);
    }
    tests.push(test);
  }
  return tests;
}

function readSubtasks(value: unknown, tests: readonly TestCase[]): ProblemSubtask[] {
  if (!Array.isArray(value)) fail("subtasks phai la mang");
  const testIds = new Set(tests.map((test) => test.id));
  const seen = new Set<string>();
  const subtasks: ProblemSubtask[] = [];
  for (const raw of value) {
    if (typeof raw !== "object" || raw === null) fail("subtasks[] phai la object");
    const entry = raw as Record<string, unknown>;
    const id = readString(entry.id, "subtasks[].id", 1, 64);
    if (seen.has(id)) fail(`subtasks[].id trung lap: ${id}`, 409);
    seen.add(id);
    const nameVi = readString(entry.nameVi, "subtasks[].nameVi", 1, 120);
    const points = readInteger(entry.points, "subtasks[].points", 0, 1_000);
    if (!Array.isArray(entry.testCaseIds) || entry.testCaseIds.length === 0) {
      fail("subtasks[].testCaseIds phai co it nhat 1 test");
    }
    const testCaseIds: string[] = [];
    for (const rawTestId of entry.testCaseIds) {
      const testId = readString(rawTestId, "subtasks[].testCaseIds[]", 1, 64);
      if (!testIds.has(testId)) fail(`subtasks[].testCaseIds tham chieu test khong ton tai: ${testId}`);
      if (!testCaseIds.includes(testId)) testCaseIds.push(testId);
    }
    const subtask: ProblemSubtask = { id, nameVi, points, testCaseIds };
    if (entry.dependsOn !== undefined) {
      if (!Array.isArray(entry.dependsOn)) fail("subtasks[].dependsOn phai la mang");
      subtask.dependsOn = entry.dependsOn.map((dep) => readString(dep, "subtasks[].dependsOn[]", 1, 64));
    }
    if (entry.partial !== undefined) subtask.partial = readBoolean(entry.partial, "subtasks[].partial");
    subtasks.push(subtask);
  }
  return subtasks;
}

function normalize(
  input: Record<string, unknown>,
  actorUid: string,
  now: string,
  previous?: StoredProblem,
): StoredProblem {
  const pick = <T>(key: string, fallback: T): T =>
    input[key] === undefined ? fallback : (input[key] as T);

  const id = previous?.id ?? readString(input.id, "id", 3, 64);
  if (!previous && !ID_PATTERN.test(id)) {
    fail("id chi gom chu thuong, so va '-', bat dau bang chu/so (3..64 ky tu)");
  }
  const tests = input.tests === undefined && previous ? previous.tests : readTests(input.tests);
  const subtasks =
    input.subtasks === undefined && previous
      ? previous.scoring.subtasks
      : input.subtasks === undefined
        ? subtasksForTests(tests)
        : readSubtasks(input.subtasks, tests);
  const maxPoints = readInteger(pick("maxPoints", previous?.scoring.maxPoints ?? 100), "maxPoints", 1, 1_000);
  const totalPoints = subtasks.reduce((sum, subtask) => sum + subtask.points, 0);
  if (totalPoints > maxPoints) {
    fail(`Tong diem subtask (${totalPoints}) vuot qua maxPoints (${maxPoints})`);
  }
  const policyInput = pick<unknown>("policy", previous?.scoring.policy);
  const checkerInput = pick<unknown>("checker", previous?.scoring.checker);
  const scoring: StoredProblem["scoring"] = { subtasks, maxPoints };
  if (policyInput !== undefined) {
    if (!POLICIES.includes(policyInput as ScoringPolicy)) fail("policy khong hop le");
    scoring.policy = policyInput as ScoringPolicy;
  }
  if (checkerInput !== undefined) {
    scoring.checker = readString(checkerInput, "checker", 1, 64);
  }

  const difficultyInput = pick<unknown>("difficulty", previous?.difficulty ?? "easy");
  if (!DIFFICULTIES.includes(difficultyInput as ProblemDifficultyLevel)) {
    fail(`difficulty phai la mot trong: ${DIFFICULTIES.join(", ")}`);
  }

  return {
    id,
    version: previous ? previous.version + 1 : 1,
    titleVi: readString(pick("titleVi", previous?.titleVi), "titleVi", 1, 200),
    statementVi: readString(pick("statementVi", previous?.statementVi), "statementVi", 1, 20_000),
    inputVi: readString(pick("inputVi", previous?.inputVi ?? ""), "inputVi", 0, 5_000),
    outputVi: readString(pick("outputVi", previous?.outputVi ?? ""), "outputVi", 0, 5_000),
    difficulty: difficultyInput as ProblemDifficultyLevel,
    tags:
      input.tags === undefined && previous
        ? previous.tags
        : input.tags === undefined
          ? []
          : readTags(input.tags),
    timeLimitMs: readInteger(pick("timeLimitMs", previous?.timeLimitMs ?? 1_000), "timeLimitMs", 100, 60_000),
    memoryLimitMb: readInteger(
      pick("memoryLimitMb", previous?.memoryLimitMb ?? 256),
      "memoryLimitMb",
      16,
      2_048,
    ),
    published:
      input.published === undefined
        ? (previous?.published ?? false)
        : readBoolean(input.published, "published"),
    tests,
    scoring,
    createdAt: previous?.createdAt ?? now,
    updatedAt: now,
    createdBy: previous?.createdBy ?? actorUid,
    updatedBy: actorUid,
  };
}

function toJudgingProblem(record: StoredProblem): JudgingProblem {
  return {
    problemId: record.id,
    version: record.version,
    tests: record.tests,
    scoring: record.scoring,
  };
}

/**
 * Server-owned problem catalog. Tests stay in this store (and the JSON snapshot) and are
 * never included in public projections; only explicit samples are exposed.
 */
export class ProblemStore {
  private readonly byId = new Map<string, StoredProblem>();
  /** Previous revisions by problem id, oldest first; used so rejudge keeps the judged version. */
  private readonly history = new Map<string, StoredProblem[]>();
  private readonly filePath: string | undefined;
  private readonly clock: () => Date;
  private readonly maxHistory: number;
  private lastPersistenceError: string | undefined;

  constructor(options: ProblemStoreOptions = {}) {
    this.filePath = options.filePath;
    this.clock = options.clock ?? (() => new Date());
    this.maxHistory = Math.max(1, options.maxHistory ?? DEFAULT_MAX_HISTORY);
    if (this.filePath) this.load();
  }

  get persistenceError(): string | undefined {
    return this.lastPersistenceError;
  }

  get size(): number {
    return this.byId.size;
  }

  list(options: { includeUnpublished?: boolean } = {}): OfficialProblemSummary[] {
    return [...this.byId.values()]
      .filter((record) => options.includeUnpublished || record.published)
      .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))
      .map((record) => this.summary(record));
  }

  get(id: string): StoredProblem | null {
    return this.byId.get(id) ?? null;
  }

  /** Full record incl. hidden tests. Only the admin HTTP layer may serialize this. */
  adminList(): StoredProblem[] {
    return [...this.byId.values()].sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
  }

  detail(id: string): OfficialProblemDetail | null {
    const record = this.byId.get(id);
    return record ? this.toDetail(record) : null;
  }

  create(input: Record<string, unknown>, actorUid: string): StoredProblem {
    const now = this.clock().toISOString();
    const record = normalize(input, actorUid, now);
    if (this.byId.has(record.id)) fail(`Problem da ton tai: ${record.id}`, 409);
    this.byId.set(record.id, record);
    this.persist();
    return record;
  }

  update(id: string, input: Record<string, unknown>, actorUid: string): StoredProblem {
    const previous = this.byId.get(id);
    if (!previous) fail(`Khong tim thay problem: ${id}`, 404);
    const now = this.clock().toISOString();
    // `id` and `createdAt/createdBy` stay immutable; every edit bumps the version so
    // submissions can record which problem revision they were judged against.
    const record = normalize(input, actorUid, now, previous);
    const versions = this.history.get(id) ?? [];
    versions.push(structuredClone(previous));
    if (versions.length > this.maxHistory) versions.splice(0, versions.length - this.maxHistory);
    this.history.set(id, versions);
    this.byId.set(id, record);
    this.persist();
    return record;
  }

  /** Only published problems accept official submissions. */
  resolveForJudging(id: string): JudgingProblem | null {
    const record = this.byId.get(id);
    if (!record || !record.published) return null;
    return toJudgingProblem(record);
  }

  /**
   * Exact-version lookup for admin rejudge. Historical revisions are returned even when the
   * problem is currently unpublished: the submission was validly judged against that revision.
   */
  resolveVersion(id: string, version: number): JudgingProblem | null {
    const current = this.byId.get(id);
    if (current && current.version === version) return toJudgingProblem(current);
    const versions = this.history.get(id);
    if (!versions) return null;
    const match = versions.find((record) => record.version === version);
    return match ? toJudgingProblem(match) : null;
  }

  private summary(record: StoredProblem): OfficialProblemSummary {
    return {
      id: record.id,
      version: record.version,
      titleVi: record.titleVi,
      difficulty: record.difficulty,
      tags: record.tags,
      timeLimitMs: record.timeLimitMs,
      memoryLimitMb: record.memoryLimitMb,
      maxPoints: record.scoring.maxPoints,
      subtasks: record.scoring.subtasks.map((subtask) => ({
        id: subtask.id,
        nameVi: subtask.nameVi,
        points: subtask.points,
        ...(subtask.partial !== undefined ? { partial: subtask.partial } : {}),
        ...(subtask.dependsOn !== undefined ? { dependsOn: subtask.dependsOn } : {}),
      })),
      published: record.published,
    };
  }

  private toDetail(record: StoredProblem): OfficialProblemDetail {
    const samples: ProblemSample[] = record.tests
      .filter((test) => test.hidden === false)
      .map((test) => ({
        id: test.id,
        name: test.name,
        input: test.input,
        expectedOutput: test.expectedOutput,
      }));
    return {
      ...this.summary(record),
      statementVi: record.statementVi,
      inputVi: record.inputVi,
      outputVi: record.outputVi,
      samples,
      updatedAt: record.updatedAt,
    };
  }

  private load(): void {
    if (!this.filePath || !existsSync(this.filePath)) return;
    try {
      const raw = readFileSync(this.filePath, "utf8");
      const parsed = JSON.parse(raw) as
        | StoredProblem[]
        | { problems?: StoredProblem[]; history?: Record<string, StoredProblem[]> };
      const records = Array.isArray(parsed) ? parsed : (parsed.problems ?? []);
      for (const record of records) {
        if (record?.id) this.byId.set(record.id, record);
      }
      if (!Array.isArray(parsed) && parsed.history) {
        for (const [id, versions] of Object.entries(parsed.history)) {
          if (Array.isArray(versions) && versions.length > 0) {
            this.history.set(id, versions);
          }
        }
      }
    } catch (error) {
      this.lastPersistenceError = error instanceof Error ? error.message : String(error);
    }
  }

  private persist(): void {
    if (!this.filePath) return;
    try {
      mkdirSync(path.dirname(this.filePath), { recursive: true });
      const temporary = `${this.filePath}.tmp`;
      writeFileSync(
        temporary,
        JSON.stringify(
          {
            problems: [...this.byId.values()],
            history: Object.fromEntries(this.history),
          },
          null,
          2,
        ),
        "utf8",
      );
      renameSync(temporary, this.filePath);
      this.lastPersistenceError = undefined;
    } catch (error) {
      // Judging continues with in-memory data; admin health surfaces the persistence error.
      this.lastPersistenceError = error instanceof Error ? error.message : String(error);
    }
  }
}

/**
 * Managed catalog first, then built-in problems (version 1). Returns null when the problem
 * is unknown or unpublished so official scoring never runs without trusted tests.
 * When `version` is given (rejudge), the exact historical revision is preferred; built-ins
 * only resolve for version 1.
 */
export function resolveJudgingProblem(
  store: ProblemStore | null | undefined,
  problemId: string,
  version?: number,
): JudgingProblem | null {
  if (version !== undefined) {
    const exact = store?.resolveVersion(problemId, version);
    if (exact) return exact;
  } else {
    const managed = store?.resolveForJudging(problemId);
    if (managed) return managed;
  }
  if (version !== undefined && version !== 1) return null;
  const builtin = BUILTIN_PROBLEMS.find((problem) => problem.id === problemId);
  if (!builtin) return null;
  return {
    problemId: builtin.id,
    version: 1,
    tests: builtin.tests,
    scoring: { subtasks: subtasksForProblem(builtin), maxPoints: 100 },
  };
}

/** Re-exported for tests that build subtask expectations from test lists. */
export { subtasksForTests };
export type { ProblemSubtaskDef };
