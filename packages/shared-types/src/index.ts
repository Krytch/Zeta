/** Shared domain contracts. No runtime or platform dependencies live in this package. */

export type EntityId = string;
export type IsoTimestamp = string;

export type SyncStatus = "synced" | "pending" | "offline" | "conflict" | "failed";
export type ConflictPolicy =
  | "field-level-lww"
  | "versioned-conflict"
  | "merge-progress-events"
  | "immutable"
  | "server-authoritative";

export type ToolchainKind =
  "gcc" | "g++" | "clang" | "clang++" | "gdb" | "lldb" | "clangd" | "cmake" | "ninja" | "make";

export interface ToolchainInfo {
  kind: ToolchainKind;
  name: string;
  version: string;
  path: string;
  available: boolean;
  compatible: boolean;
  configured: boolean;
  note?: string;
}

export type CompilerProfileId = "learning" | "competitive" | "strict" | "sanitizer" | "custom";
export type CppStandard = "c++11" | "c++14" | "c++17" | "c++20" | "c++23";

export interface CompilerProfile {
  id: CompilerProfileId;
  label: string;
  labelVi: string;
  descriptionVi: string;
  standard: CppStandard;
  args: readonly string[];
  noteVi?: string;
}

export interface ToolchainConfig {
  compilerPath: string;
  debuggerPath?: string;
  profileId: CompilerProfileId;
  standard: CppStandard;
  extraArgs: string[];
  customFlags: string;
}

export interface SourceFile {
  path: string;
  content: string;
}

export interface CompileRequest {
  executionId: string;
  projectId: EntityId;
  toolchainPath: string;
  standard: CppStandard;
  args: readonly string[];
  sources: readonly SourceFile[];
  entryPath: string;
  /** Runtime limit in milliseconds. */
  timeoutMs: number;
  /** Optional compile-time limit; defaults to 30 seconds. */
  compileTimeoutMs?: number;
  outputLimitBytes: number;
  /** "cpp" (default) compiles then runs; "python" runs the interpreter directly. */
  language?: LanguageMode;
}

export type DiagnosticSeverity = "error" | "warning" | "note" | "info";

export interface Diagnostic {
  severity: DiagnosticSeverity;
  file: string;
  line: number;
  column: number;
  message: string;
  raw: string;
}

export interface CompileResult {
  ok: boolean;
  exitCode: number | null;
  stdout: string;
  stderr: string;
  diagnostics: readonly Diagnostic[];
  durationMs: number;
  timedOut: boolean;
  cancelled: boolean;
  truncated: boolean;
  cacheHit: boolean;
}

export interface RunRequest {
  executionId: string;
  executablePath: string;
  stdin: string;
  timeoutMs: number;
  memoryLimitMb?: number;
  outputLimitBytes: number;
  workingDirectory?: string;
}

export interface ExecutionResult {
  ok: boolean;
  exitCode: number | null;
  stdout: string;
  stderr: string;
  durationMs: number;
  timedOut: boolean;
  cancelled: boolean;
  truncated: boolean;
}

export type JudgeLanguageId = "cpp17" | "cpp20" | "python3" | "java";

export interface LanguageSpec {
  id: JudgeLanguageId;
  /** Human label shown in UI. */
  label: string;
  /** "cpp" | "python" | "java" - coarse runtime family for adapters. */
  family: "cpp" | "python" | "java";
  version: string;
  sourceFileName: string;
  compileCommand?: readonly string[];
  runCommand: readonly string[];
  /** Compiler flags/profile ids this language accepts (cpp family). */
  profileIds?: readonly string[];
  enabled: boolean;
  /** Server-side availability; desktop/local may differ. */
  sandboxRequired: boolean;
}

/** One local compile+run operation. Mirrors the Rust serde-flattened ExecuteRequest. */
export interface ExecuteRequest extends CompileRequest {
  stdin: string;
  memoryLimitMb?: number;
}

export interface ExecuteResult {
  compile: CompileResult;
  run: ExecutionResult | null;
}

export type LanguageMode = "cpp" | "python" | "java";

export type Verdict =
  | "AC"
  | "WA"
  | "TLE"
  | "MLE"
  | "CE"
  | "RE"
  | "SE"
  | "SKIPPED"
  | "PARTIAL"
  | "QUEUED"
  | "RUNNING"
  | "PENDING";

export interface TestCase {
  id: string;
  name: string;
  input: string;
  expectedOutput: string;
  hidden?: boolean;
  weight?: number;
  /** Optional subtask/group id (for scoring display). */
  subtaskId?: string;
}

export interface ProblemSubtask {
  id: string;
  nameVi: string;
  points: number;
  /** Test case ids belonging to this subtask. */
  testCaseIds: readonly string[];
  /** Subtask ids that must be fully solved before this group can earn points. */
  dependsOn?: readonly string[];
  /** Award proportional points for passed tests instead of all-or-nothing. */
  partial?: boolean;
}

export interface TestResult extends ExecutionResult {
  testCaseId: string;
  passed: boolean;
  expectedOutput: string;
  actualOutput: string;
  verdict?: Verdict;
  message?: string;
}

export interface JudgeTestResult {
  testCaseId: string;
  name: string;
  verdict: Verdict;
  passed: boolean;
  stdout: string;
  stderr: string;
  exitCode: number | null;
  durationMs: number;
  timedOut: boolean;
  truncated: boolean;
  memoryKb?: number;
  message?: string;
  /** Relative test weight for weighted scoring (defaults to 1). */
  weight?: number;
  /** Fraction of this test's weight earned in [0,1]; best custom-checker result. */
  scoreFraction?: number;
}

export interface SubtaskScore {
  subtaskId: string;
  nameVi: string;
  points: number;
  earnedPoints: number;
  passed: number;
  total: number;
  /** True only when every test in the group earned full credit. */
  solved?: boolean;
  /** Dependency subtask ids that blocked this group. */
  blockedBy?: readonly string[];
  scorePercent?: number;
}

export type ScoringPolicy = "all-or-nothing" | "proportional";

export interface ScoringConfig {
  policy?: ScoringPolicy;
  subtasks?: readonly ProblemSubtask[];
  /** When provided, the total subtask points must not exceed this value. */
  maxPoints?: number;
  /** Checker identity used to produce test verdicts. "exact" is the built-in normalizer. */
  checker?: string;
}

export type ProblemDifficultyLevel = "starter" | "easy" | "medium" | "hard";

/** Sample shown to competitors. Hidden tests never appear in public projections. */
export interface ProblemSample {
  id: string;
  name: string;
  input: string;
  expectedOutput: string;
}

export interface ProblemSubtaskSummary {
  id: string;
  nameVi: string;
  points: number;
  partial?: boolean;
  dependsOn?: readonly string[];
}

/** Public problem metadata served to clients (never includes hidden tests). */
export interface OfficialProblemSummary {
  id: string;
  version: number;
  titleVi: string;
  difficulty: ProblemDifficultyLevel;
  tags: readonly string[];
  timeLimitMs: number;
  memoryLimitMb: number;
  maxPoints: number;
  subtasks: readonly ProblemSubtaskSummary[];
  published: boolean;
}

export interface OfficialProblemDetail extends OfficialProblemSummary {
  statementVi: string;
  inputVi: string;
  outputVi: string;
  samples: readonly ProblemSample[];
  updatedAt: IsoTimestamp;
}

export interface JudgeRunResult {
  verdict: Verdict;
  passed: number;
  total: number;
  scorePercent: number;
  /** Sum of earned subtask points (or passed-count when no subtasks). */
  scorePoints?: number;
  maxPoints?: number;
  compile: CompileResult;
  results: JudgeTestResult[];
  subtasks?: SubtaskScore[];
  durationMs: number;
}

export type ExecutionEnvironment = "local" | "remote" | "demonstration";

export type SubmissionStatus = "QUEUED" | "RUNNING" | "DONE" | "ERROR" | "CANCELLED";

export interface SubmissionTimelineEntry {
  status: SubmissionStatus;
  at: IsoTimestamp;
  note?: string;
}

export interface SubmissionTestSummary {
  testCaseId: string;
  name: string;
  verdict: Verdict;
  passed: boolean;
  durationMs: number;
  memoryKb?: number;
  /** Safe, human-readable message; never hidden input or expected output. */
  message?: string;
}

export interface SubmissionCompileOutput {
  ok: boolean;
  exitCode: number | null;
  stdout: string;
  stderr: string;
  durationMs: number;
  diagnostics: readonly Diagnostic[];
}

export interface SubmissionJudgeConfig {
  judgeVersion: string;
  languageId: JudgeLanguageId | string;
  languageVersion?: string;
  isolation: string;
  timeoutMs: number;
  compileTimeoutMs?: number;
  outputLimitBytes: number;
  memoryLimitMb?: number;
  checker?: string;
  policy?: ScoringPolicy;
  /** Compiler/interpreter path captured at submission time (rejudge policy snapshot). */
  toolchainPath?: string;
  entryPath?: string;
  args?: readonly string[];
}

/** Server-owned submission record. Source code is only returned to owner/admin. */
export interface OnlineSubmission {
  id: string;
  userId: string;
  problemId: EntityId;
  problemVersion?: number;
  language: string;
  source: string;
  createdAt: IsoTimestamp;
  updatedAt?: IsoTimestamp;
  verdict: Verdict;
  score?: number;
  maxScore?: number;
  scorePercent?: number;
  durationMs?: number;
  memoryKb?: number;
  status: SubmissionStatus;
  judgeVersion: string;
  judgeConfig?: SubmissionJudgeConfig;
  compileOutput?: SubmissionCompileOutput;
  testResults?: readonly SubmissionTestSummary[];
  error?: string;
  rejudgeOf?: string;
  rejudgeIds?: readonly string[];
  timeline: readonly SubmissionTimelineEntry[];
}

/** Public list projection: never includes source, compiler output or per-test stdout. */
export interface SubmissionListItem {
  id: string;
  userId: string;
  problemId: EntityId;
  problemVersion?: number;
  language: string;
  createdAt: IsoTimestamp;
  updatedAt?: IsoTimestamp;
  verdict: Verdict;
  score?: number;
  maxScore?: number;
  scorePercent?: number;
  durationMs?: number;
  memoryKb?: number;
  status: SubmissionStatus;
  judgeVersion: string;
  hasSource: boolean;
  rejudgeOf?: string;
  rejudgeIds?: readonly string[];
}

export interface Submission {
  id: EntityId;
  problemId: EntityId;
  source: string;
  verdict: Verdict;
  environment: ExecutionEnvironment;
  createdAt: IsoTimestamp;
  language?: LanguageMode;
  scorePercent?: number;
  scorePoints?: number;
  maxPoints?: number;
  durationMs?: number;
  memoryKb?: number;
}

export interface Note {
  id: EntityId;
  entityId: EntityId;
  title: string;
  body: string;
  version: number;
  updatedAt: IsoTimestamp;
  deleted: boolean;
  syncStatus: SyncStatus;
}

export interface Bookmark {
  id: EntityId;
  entityId: EntityId;
  createdAt: IsoTimestamp;
}

export interface ProjectFile {
  path: string;
  content: string;
}

export interface Project {
  id: EntityId;
  name: string;
  files: readonly ProjectFile[];
  activeFile: string;
  profileId: CompilerProfileId;
  updatedAt: IsoTimestamp;
  version: number;
  syncStatus: SyncStatus;
}

export interface ProgressEvent {
  id: EntityId;
  entityId: EntityId;
  eventType: "lesson_started" | "lesson_completed" | "checkpoint_passed" | "problem_solved";
  payload: Record<string, unknown>;
  occurredAt: IsoTimestamp;
  version: number;
  syncedAt: IsoTimestamp | null;
}

export interface UserSettings {
  language: "vi" | "en";
  theme: "dark" | "light";
  toolchainPath: string;
  profileId: CompilerProfileId;
  autoSync: boolean;
  syncMode: "offline" | "cloud";
  /** Active learning/programming mode. Defaults to "cpp". */
  languageMode?: LanguageMode;
}

export type DependencyKind = "required" | "recommended" | "support" | "independent" | "parallel";

export interface DependencyEdge {
  fromId: EntityId;
  toId: EntityId;
  kind: DependencyKind;
  noteVi?: string;
}

export type CurriculumLevel = "CORE" | "INTERMEDIATE" | "ADVANCED" | "EXPERT";
export type ContentKind =
  "foundation" | "algorithm" | "data-structure" | "graph" | "tree" | "math" | "string" | "geometry";

export interface LessonStep {
  headingVi: string;
  bodyVi: string;
}

export interface Lesson {
  id: EntityId;
  moduleId: EntityId;
  titleVi: string;
  titleEn: string;
  kind: ContentKind;
  level: CurriculumLevel;
  summaryVi: string;
  prerequisites: readonly EntityId[];
  steps: readonly LessonStep[];
  cpp17Code?: string;
  /** Python starter/sample code for Python-mode lessons. */
  pythonCode?: string;
  /** Defaults to "cpp" when omitted. */
  language?: LanguageMode;
  complexityVi?: string;
  checkpointVi?: string;
  exercises: readonly EntityId[];
  references: readonly string[];
}

export interface Problem {
  id: EntityId;
  titleVi: string;
  source: string;
  url: string;
  topicIds: readonly EntityId[];
  level: CurriculumLevel;
  language?: LanguageMode;
}

export interface CurriculumModule {
  id: EntityId;
  part: string;
  titleVi: string;
  descriptionVi: string;
  lessonIds: readonly EntityId[];
}

export interface OutboxOperation {
  id: EntityId;
  entityId: EntityId;
  entityType: "settings" | "note" | "project" | "progress" | "bookmark" | "submission";
  opType: "create" | "update" | "delete";
  payload: Record<string, unknown>;
  policy: ConflictPolicy;
  idempotencyKey: string;
  version: number;
  createdAt: IsoTimestamp;
  retryCount: number;
  status: SyncStatus;
  lastError: string | null;
  nextAttemptAt: IsoTimestamp | null;
}

export interface SyncSnapshot {
  deviceId: string;
  lastSuccessfulSync: IsoTimestamp | null;
  status: SyncStatus;
  pendingCount: number;
  conflictCount: number;
  failedCount: number;
}
