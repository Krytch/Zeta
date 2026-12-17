import { CONFLICT_POLICY_BY_ENTITY, getProfile, outboxKey } from "@platform/config";
import type {
  CompilerProfileId,
  CompileResult,
  ConflictPolicy,
  CppStandard,
  EntityId,
  ExecutionResult,
  JudgeRunResult,
  JudgeTestResult,
  OutboxOperation,
  ProblemSubtask,
  ProgressEvent,
  ScoringPolicy,
  TestCase,
  UserSettings,
  Verdict,
} from "@platform/shared-types";

export function newId(prefix: string): string {
  const random = globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2);
  return `${prefix}_${random.replaceAll("-", "")}`;
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function createOutboxOperation(input: {
  entityId: EntityId;
  entityType: OutboxOperation["entityType"];
  opType: OutboxOperation["opType"];
  payload: Record<string, unknown>;
  version: number;
}): OutboxOperation {
  const policy = CONFLICT_POLICY_BY_ENTITY[input.entityType] ?? "versioned-conflict";
  return {
    id: newId("op"),
    entityId: input.entityId,
    entityType: input.entityType,
    opType: input.opType,
    payload: input.payload,
    policy: policy as ConflictPolicy,
    idempotencyKey: outboxKey(input.entityId, input.version, input.opType),
    version: input.version,
    createdAt: nowIso(),
    retryCount: 0,
    status: "pending",
    lastError: null,
    nextAttemptAt: null,
  };
}

export interface FieldChange<T> {
  field: keyof T;
  value: T[keyof T];
  version: number;
  updatedAt: string;
}

/**
 * Field-level last-writer-wins for settings. Newer per-field version wins; equal
 * versions are compared by timestamp so a genuine tie is still deterministic.
 * Fields are never dropped silently: conflicts are returned to the caller.
 */
export interface SettingsVersionMap {
  local: Partial<Record<keyof UserSettings, number>>;
  remote: Partial<Record<keyof UserSettings, number>>;
  localUpdatedAt: Partial<Record<keyof UserSettings, string>>;
  remoteUpdatedAt: string;
}

export function mergeSettings(
  local: UserSettings,
  remote: UserSettings,
  versions: SettingsVersionMap,
): { merged: UserSettings; conflicts: Array<keyof UserSettings> } {
  const fields = Object.keys(local) as Array<keyof UserSettings>;
  const merged = { ...local };
  const conflicts: Array<keyof UserSettings> = [];
  for (const field of fields) {
    const localVersion = versions.local[field] ?? 0;
    const remoteVersion = versions.remote[field] ?? 0;
    if (remoteVersion > localVersion) {
      (merged as Record<string, unknown>)[field] = remote[field];
    } else if (remoteVersion === localVersion) {
      if (remote[field] === local[field]) continue;
      const localAt = versions.localUpdatedAt[field] ?? "1970-01-01T00:00:00.000Z";
      if (versions.remoteUpdatedAt > localAt) {
        (merged as Record<string, unknown>)[field] = remote[field];
      } else {
        conflicts.push(field);
      }
    }
  }
  return { merged, conflicts };
}

/** Progress events are append-only facts; merging is a de-duplicated union. */
export function mergeProgressEvents(
  local: readonly ProgressEvent[],
  remote: readonly ProgressEvent[],
): ProgressEvent[] {
  const byId = new Map<string, ProgressEvent>();
  for (const event of [...local, ...remote]) {
    const existing = byId.get(event.id);
    if (!existing || event.version > existing.version) byId.set(event.id, event);
  }
  return [...byId.values()].sort((a, b) => a.occurredAt.localeCompare(b.occurredAt));
}

export function mergeNoteVersions(
  localVersion: number,
  remoteVersion: number,
): "local" | "remote" | "conflict" {
  if (localVersion === remoteVersion) return "conflict";
  return localVersion > remoteVersion ? "local" : "remote";
}

export function resolveConflict(
  policy: ConflictPolicy,
  local: unknown,
  remote: unknown,
): { value: unknown; conflict: boolean; reason: string } {
  switch (policy) {
    case "immutable":
      return { value: local, conflict: local !== undefined, reason: "immutable-record" };
    case "server-authoritative":
      return { value: remote, conflict: false, reason: "server-authoritative" };
    case "merge-progress-events":
      return {
        value: mergeProgressEvents(local as ProgressEvent[], remote as ProgressEvent[]),
        conflict: false,
        reason: "event-union",
      };
    case "field-level-lww":
      return { value: remote, conflict: false, reason: "per-field-version" };
    case "versioned-conflict":
      return {
        value: local,
        conflict: true,
        reason: "explicit-resolution-required",
      };
  }
}

export function buildCompilerArgs(
  profileId: CompilerProfileId,
  standard: CppStandard,
  extraArgs: readonly string[],
  customFlags: string,
): string[] {
  const profile = getProfile(profileId);
  const base = profileId === "custom" ? tokenizeFlags(customFlags) : [...profile.args];
  const standardFlag = `-std=${standard}`;
  if (!base.includes(standardFlag)) base.push(standardFlag);
  return [...base, ...extraArgs];
}

export function tokenizeFlags(input: string): string[] {
  const tokens = input.match(/(?:[^\s"']+|"[^"]*"|'[^']*')+/g) ?? [];
  return tokens.map((token) => token.replace(/^["']|["']$/g, "")).filter(Boolean);
}

/** Accent-free lower-case text so unicode61 FTS matches "da cu so" against "đạ cú số". */
export function normalizeVietnamese(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "d")
    .toLowerCase()
    .trim();
}

export function ftsQuery(input: string): string {
  const terms = normalizeVietnamese(input)
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
  return terms.map((term) => `"${term}"`).join(" AND ");
}

export function normalizeOutput(value: string): string {
  return value.replace(/\r\n/g, "\n").trimEnd();
}

export function verdictFromRun(input: {
  compile: CompileResult;
  run: ExecutionResult | null;
  expectedOutput?: string;
}): Verdict {
  if (!input.compile.ok) return "CE";
  const run = input.run;
  if (!run) return "RE";
  if (run.cancelled) return "SKIPPED";
  if (run.timedOut) return "TLE";
  if (!run.ok) return "RE";
  if (input.expectedOutput !== undefined) {
    return normalizeOutput(run.stdout) === normalizeOutput(input.expectedOutput) ? "AC" : "WA";
  }
  return "AC";
}

export type ScoreSubtaskInput = ProblemSubtask;

export interface ScoreOptions {
  /** Default policy for groups that do not set `partial` explicitly. */
  policy?: ScoringPolicy;
  /** When provided, the sum of subtask points must not exceed this value. */
  maxPoints?: number;
}

/** Clamp a custom checker's fractional score into [0, 1]. */
function clampFraction(value: number | undefined, passed: boolean): number {
  if (value === undefined || !Number.isFinite(value)) return passed ? 1 : 0;
  return Math.min(1, Math.max(0, value));
}

function weightOf(result: JudgeTestResult): number {
  const weight = result.weight ?? 1;
  return Number.isFinite(weight) && weight > 0 ? weight : 1;
}

export function scoreJudgeResults(
  compile: CompileResult,
  results: readonly JudgeTestResult[],
  subtasksInput?: readonly ScoreSubtaskInput[],
  options: ScoreOptions = {},
): JudgeRunResult {
  const total = results.length;
  const fractions = results.map((result) => clampFraction(result.scoreFraction, result.verdict === "AC"));
  const fullyPassed = fractions.filter((fraction) => fraction >= 1).length;
  const durationMs =
    compile.durationMs + results.reduce((sum, result) => sum + result.durationMs, 0);

  let verdict: Verdict = "AC";
  if (!compile.ok) verdict = "CE";
  else if (total === 0) verdict = "AC";
  else if (results.some((result) => result.verdict === "RE")) verdict = "RE";
  else if (results.some((result) => result.verdict === "TLE")) verdict = "TLE";
  else if (results.some((result) => result.verdict === "MLE")) verdict = "MLE";
  else if (results.some((result) => result.verdict === "WA")) verdict = "WA";
  else if (results.some((result) => result.verdict === "SKIPPED")) verdict = "SKIPPED";
  else if (results.some((result) => result.verdict === "PARTIAL")) verdict = "PARTIAL";
  else if (fractions.some((fraction) => fraction < 1)) verdict = "PARTIAL";

  const byId = new Map(results.map((result) => [result.testCaseId, result]));
  const fractionById = new Map(results.map((result, index) => [result.testCaseId, fractions[index] ?? 0]));

  if (subtasksInput && subtasksInput.length > 0) {
    const maxPoints = options.maxPoints ?? subtasksInput.reduce((sum, task) => sum + task.points, 0);
    const declaredPoints = subtasksInput.reduce((sum, task) => sum + task.points, 0);
    if (!Number.isFinite(declaredPoints) || declaredPoints < 0 || declaredPoints > maxPoints) {
      throw new RangeError(
        `Tổng điểm subtask (${declaredPoints}) vượt quá điểm tối đa (${maxPoints}).`,
      );
    }
    const bySubtaskId = new Map(subtasksInput.map((task) => [task.id, task]));
    const resolved = new Map<string, { solved: boolean; blockedBy: string[] }>();

    const groupFraction = (task: ScoreSubtaskInput): { fraction: number; passed: number; total: number } => {
      const cases = task.testCaseIds
        .map((id) => ({ result: byId.get(id), fraction: fractionById.get(id) ?? 0 }))
        .filter((entry): entry is { result: JudgeTestResult; fraction: number } => Boolean(entry.result));
      const weightSum = cases.reduce((sum, entry) => sum + weightOf(entry.result), 0);
      const earned = cases.reduce((sum, entry) => sum + weightOf(entry.result) * entry.fraction, 0);
      return {
        fraction: weightSum > 0 ? earned / weightSum : 0,
        passed: cases.filter((entry) => entry.fraction >= 1).length,
        total: cases.length,
      };
    };

    const resolve = (task: ScoreSubtaskInput, seen: Set<string>): { solved: boolean; blockedBy: string[] } => {
      const cached = resolved.get(task.id);
      if (cached) return cached;
      if (seen.has(task.id)) {
        // Cyclic dependency: never award points based on an unverifiable chain.
        return { solved: false, blockedBy: [...seen] };
      }
      seen.add(task.id);
      const blockedBy: string[] = [];
      for (const dependencyId of task.dependsOn ?? []) {
        const dependency = bySubtaskId.get(dependencyId);
        if (!dependency || !resolve(dependency, new Set(seen)).solved) blockedBy.push(dependencyId);
      }
      const group = groupFraction(task);
      const solved = blockedBy.length === 0 && group.total > 0 && group.fraction >= 1;
      const value = { solved, blockedBy };
      resolved.set(task.id, value);
      return value;
    };

    const subtasks = subtasksInput.map((task) => {
      const group = groupFraction(task);
      const resolution = resolve(task, new Set());
      const policy: ScoringPolicy =
        task.partial === true ? "proportional" : (options.policy ?? "all-or-nothing");
      const earnedPoints =
        resolution.blockedBy.length > 0
          ? 0
          : policy === "proportional"
            ? Math.round(task.points * group.fraction * 100) / 100
            : group.total > 0 && group.fraction >= 1
              ? task.points
              : 0;
      return {
        subtaskId: task.id,
        nameVi: task.nameVi,
        points: task.points,
        earnedPoints,
        passed: group.passed,
        total: group.total,
        solved: resolution.solved,
        ...(resolution.blockedBy.length > 0 ? { blockedBy: resolution.blockedBy } : {}),
        scorePercent: task.points > 0 ? Math.round((earnedPoints / task.points) * 100) : 0,
      };
    });

    const scorePoints = Math.round(subtasks.reduce((sum, task) => sum + task.earnedPoints, 0) * 100) / 100;
    const scorePercent = maxPoints > 0 ? Math.min(100, Math.round((scorePoints / maxPoints) * 100)) : 0;
    return {
      verdict,
      passed: fullyPassed,
      total,
      scorePercent,
      scorePoints: Math.min(scorePoints, maxPoints),
      maxPoints,
      compile,
      results: [...results],
      subtasks,
      durationMs,
    };
  }

  const weightSum = results.reduce((sum, result) => sum + weightOf(result), 0);
  const earned = results.reduce((sum, result, index) => sum + weightOf(result) * (fractions[index] ?? 0), 0);
  const scorePercent = total === 0 ? (compile.ok ? 100 : 0) : weightSum > 0 ? Math.round((earned / weightSum) * 100) : 0;

  return {
    verdict,
    passed: fullyPassed,
    total,
    scorePercent,
    compile,
    results: [...results],
    durationMs,
  };
}

export function buildJudgeTestResult(
  testCase: TestCase,
  compile: CompileResult,
  run: ExecutionResult | null,
): JudgeTestResult {
  const expected = testCase.expectedOutput;
  const verdict = verdictFromRun({ compile, run, expectedOutput: expected });
  const stdout = run?.stdout ?? "";
  return {
    testCaseId: testCase.id,
    name: testCase.name,
    verdict,
    passed: verdict === "AC",
    stdout,
    stderr: [compile.stderr, run?.stderr].filter(Boolean).join("\n"),
    exitCode: run?.exitCode ?? compile.exitCode,
    durationMs: run?.durationMs ?? 0,
    timedOut: run?.timedOut ?? false,
    truncated: (run?.truncated ?? false) || compile.truncated,
    ...(verdict === "WA"
      ? { message: "Output khác expected (đã chuẩn hoá cuối dòng)." }
      : verdict === "CE"
        ? { message: "Biên dịch lỗi." }
        : verdict === "TLE"
          ? { message: "Vượt giới hạn thời gian." }
          : verdict === "RE"
            ? { message: "Lỗi runtime / exit code khác 0." }
            : {}),
  };
}

export * from "./test-generator.ts";
