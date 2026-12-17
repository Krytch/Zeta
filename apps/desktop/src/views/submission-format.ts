/**
 * Presentation-only helpers for the submission history/detail view.
 * Kept free of React and network code so the formatting contract is unit-testable.
 */

const VERDICT_LABELS: Record<string, string> = {
  AC: "ACCEPTED",
  WA: "WRONG_ANSWER",
  CE: "COMPILATION_ERROR",
  TLE: "TIME_LIMIT_EXCEEDED",
  MLE: "MEMORY_LIMIT_EXCEEDED",
  RE: "RUNTIME_ERROR",
  SE: "SYSTEM_ERROR",
  SKIPPED: "SKIPPED",
  PARTIAL: "PARTIAL",
  QUEUED: "QUEUED",
  RUNNING: "RUNNING",
  PENDING: "PENDING",
};

export function verdictLabel(verdict: string): string {
  return VERDICT_LABELS[verdict] ?? verdict;
}

export function verdictTone(verdict: string): "ok" | "error" | "warn" | "" {
  if (verdict === "AC") return "ok";
  if (verdict === "PARTIAL") return "warn";
  if (verdict === "QUEUED" || verdict === "RUNNING" || verdict === "PENDING") return "";
  return "error";
}

export function formatScore(record: {
  score?: number | undefined;
  maxScore?: number | undefined;
  scorePercent?: number | undefined;
}): string {
  if (record.score !== undefined && record.maxScore !== undefined && record.maxScore > 0) {
    const percent = record.scorePercent ?? (record.score / record.maxScore) * 100;
    return `${record.score}/${record.maxScore} (${percent}%)`;
  }
  if (record.scorePercent !== undefined) return `${record.scorePercent}%`;
  return "—";
}

export function formatRuntime(ms: number | undefined): string {
  if (ms === undefined || !Number.isFinite(ms)) return "—";
  if (ms < 1000) return `${Math.round(ms)} ms`;
  return `${(ms / 1000).toFixed(2)} s`;
}

export function formatMemory(kb: number | undefined): string {
  if (kb === undefined || !Number.isFinite(kb)) return "—";
  if (kb < 1024) return `${Math.round(kb)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

export interface SubmissionQueryInput {
  verdict?: string;
  language?: string;
  problemId?: string;
  status?: string;
  sort?: string;
  order?: string;
  limit?: number;
  offset?: number;
}

export function buildSubmissionQuery(input: SubmissionQueryInput): string {
  const params = new URLSearchParams();
  if (input.verdict) params.set("verdict", input.verdict);
  if (input.language) params.set("language", input.language);
  if (input.problemId?.trim()) params.set("problemId", input.problemId.trim());
  if (input.status) params.set("status", input.status);
  if (input.sort) params.set("sort", input.sort);
  if (input.order) params.set("order", input.order);
  if (input.limit !== undefined) params.set("limit", String(input.limit));
  if (input.offset !== undefined) params.set("offset", String(input.offset));
  const query = params.toString();
  return query ? `?${query}` : "";
}
