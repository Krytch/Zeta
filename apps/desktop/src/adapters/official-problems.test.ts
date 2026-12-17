import { describe, expect, it } from "vitest";
import type { OfficialProblemDetail } from "@platform/shared-types";
import { fetchOfficialProblem, fetchOfficialProblems, officialToBuiltin } from "./official-problems";

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

const detail: OfficialProblemDetail = {
  id: "p-managed",
  version: 3,
  titleVi: "Tổng hai số",
  difficulty: "hard",
  tags: ["math"],
  timeLimitMs: 1000,
  memoryLimitMb: 128,
  maxPoints: 100,
  subtasks: [{ id: "all", nameVi: "Toàn bộ", points: 100 }],
  published: true,
  statementVi: "In a + b.",
  inputVi: "Hai số nguyên.",
  outputVi: "Một số nguyên.",
  samples: [{ id: "sample", name: "Mẫu", input: "1 2\n", expectedOutput: "3" }],
  updatedAt: "2026-12-13T00:00:00.000Z",
};

describe("managed official problem projection", () => {
  it("maps public samples to local tests and keeps server-only data out", () => {
    const projected = officialToBuiltin(detail);
    expect(projected.id).toBe("p-managed");
    expect(projected.difficulty).toBe("hard");
    expect(projected.official).toBe(true);
    expect(projected.tests).toHaveLength(1);
    expect(projected.tests[0]).toMatchObject({ id: "sample", input: "1 2\n", expectedOutput: "3" });
    expect(projected).not.toHaveProperty("hiddenTests");
    expect(projected.sampleCodeCpp17).toBeUndefined();
  });

  it("returns an empty catalog when the server is unreachable", async () => {
    const failing = (() => Promise.reject(new Error("offline"))) as unknown as typeof fetch;
    await expect(fetchOfficialProblems("http://127.0.0.1:1", failing)).resolves.toEqual({
      problems: [],
      error: "offline",
    });
    await expect(fetchOfficialProblems("", failing)).resolves.toEqual({ problems: [] });
  });

  it("lists published problem summaries", async () => {
    const fetchStub = (async () =>
      jsonResponse(200, { problems: [{ id: "p-managed", titleVi: "Tổng hai số" }] })) as unknown as typeof fetch;
    const result = await fetchOfficialProblems("http://server/", fetchStub);
    expect(result.problems.map((p) => p.id)).toEqual(["p-managed"]);
    expect(result.error).toBeUndefined();
  });

  it("unwraps a direct detail response and reports HTTP failures", async () => {
    const ok = (async () => jsonResponse(200, detail)) as unknown as typeof fetch;
    await expect(fetchOfficialProblem("http://server", "p-managed", ok)).resolves.toEqual({
      problem: detail,
    });

    const missing = (async () => jsonResponse(404, { error: "not found" })) as unknown as typeof fetch;
    await expect(fetchOfficialProblem("http://server", "p-managed", missing)).resolves.toEqual({
      problem: null,
      error: "HTTP 404",
    });
  });
});
