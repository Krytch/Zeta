import type { BuiltinProblem } from "@platform/problems";
import type { OfficialProblemDetail, OfficialProblemSummary } from "@platform/shared-types";

/**
 * Official problems are authored server-side; the client only ever sees public
 * summaries, statements and `hidden: false` samples. Local IDE runs therefore
 * use the public samples, while official submissions are graded against the
 * server-side tests.
 */
export function officialToBuiltin(detail: OfficialProblemDetail): BuiltinProblem {
  return {
    id: detail.id,
    titleVi: detail.titleVi,
    statementVi: detail.statementVi,
    inputVi: detail.inputVi,
    outputVi: detail.outputVi,
    difficulty: detail.difficulty,
    tags: detail.tags,
    official: true,
    tests: detail.samples.map((sample) => ({
      id: sample.id,
      name: sample.name,
      input: sample.input,
      expectedOutput: sample.expectedOutput,
    })),
  };
}

export interface OfficialProblemListResult {
  problems: OfficialProblemSummary[];
  error?: string;
}

export interface OfficialProblemDetailResult {
  problem: OfficialProblemDetail | null;
  error?: string;
}

function baseUrl(apiBase: string): string {
  return apiBase.replace(/\/$/, "");
}

function errorMessage(cause: unknown): string {
  return cause instanceof Error ? cause.message : String(cause);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export async function fetchOfficialProblems(
  apiBase: string,
  fetchImpl: typeof fetch = fetch,
): Promise<OfficialProblemListResult> {
  if (!baseUrl(apiBase)) return { problems: [] };
  try {
    const response = await fetchImpl(`${baseUrl(apiBase)}/api/problems`);
    if (!response.ok) return { problems: [], error: `HTTP ${response.status}` };
    const body: unknown = await response.json();
    if (!isRecord(body) || !Array.isArray(body.problems)) {
      return { problems: [], error: "Invalid /api/problems response" };
    }
    return { problems: body.problems as OfficialProblemSummary[] };
  } catch (cause) {
    return { problems: [], error: errorMessage(cause) };
  }
}

export async function fetchOfficialProblem(
  apiBase: string,
  id: string,
  fetchImpl: typeof fetch = fetch,
): Promise<OfficialProblemDetailResult> {
  if (!baseUrl(apiBase)) return { problem: null };
  try {
    const response = await fetchImpl(`${baseUrl(apiBase)}/api/problems/${encodeURIComponent(id)}`);
    if (!response.ok) return { problem: null, error: `HTTP ${response.status}` };
    const body: unknown = await response.json();
    // The detail endpoint returns the OfficialProblemDetail directly.
    if (!isRecord(body) || typeof body.id !== "string") {
      return { problem: null, error: "Invalid problem detail response" };
    }
    return { problem: body as unknown as OfficialProblemDetail };
  } catch (cause) {
    return { problem: null, error: errorMessage(cause) };
  }
}
