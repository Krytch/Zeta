import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { ProblemStore, ProblemStoreError, resolveJudgingProblem } from "./problem-store.ts";

const tempDirs: string[] = [];

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) rmSync(dir, { recursive: true, force: true });
  }
});

function tempFile(): string {
  const dir = mkdtempSync(path.join(tmpdir(), "cp-problems-"));
  tempDirs.push(dir);
  return path.join(dir, "problems.json");
}

function baseProblem(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: "p-managed-sum",
    titleVi: "Tong hai so",
    statementVi: "Nhap hai so nguyen, in tong.",
    inputVi: "Hai so nguyen.",
    outputVi: "Tong.",
    difficulty: "easy",
    timeLimitMs: 1_000,
    memoryLimitMb: 128,
    published: true,
    tests: [
      { id: "sample", name: "Mau", input: "2 3\n", expectedOutput: "5", hidden: false },
      { id: "private", name: "An", input: "10 20\n", expectedOutput: "30", hidden: true },
    ],
    subtasks: [
      {
        id: "all",
        nameVi: "Toan bo",
        points: 100,
        testCaseIds: ["sample", "private"],
      },
    ],
    maxPoints: 100,
    ...overrides,
  };
}

describe("problem catalog", () => {
  it("keeps hidden tests out of public projections but exposes samples", () => {
    const store = new ProblemStore();
    const record = store.create(baseProblem(), "admin-1");
    expect(record.version).toBe(1);
    expect(record.tests).toHaveLength(2);

    const summary = store.list();
    expect(summary).toHaveLength(1);
    expect(summary[0]?.maxPoints).toBe(100);
    expect(JSON.stringify(summary)).not.toContain("10 20");

    const detail = store.detail("p-managed-sum");
    expect(detail?.samples).toEqual([
      { id: "sample", name: "Mau", input: "2 3\n", expectedOutput: "5" },
    ]);
    const serialized = JSON.stringify(detail);
    expect(serialized).not.toContain("10 20");
    expect(detail && "tests" in detail).toBe(false);

    // Admin projection is the only place full tests are serialized.
    expect(JSON.stringify(store.adminList())).toContain("10 20");
  });

  it("bumps versions and resolves the exact revision used for judging", () => {
    const store = new ProblemStore();
    const first = store.create(baseProblem(), "admin-1");
    expect(first.version).toBe(1);

    const second = store.update(
      "p-managed-sum",
      {
        ...baseProblem(),
        tests: [
          { id: "sample", name: "Mau", input: "2 3\n", expectedOutput: "5", hidden: false },
          { id: "private", name: "An", input: "10 20\n", expectedOutput: "31", hidden: true },
        ],
      },
      "admin-2",
    );
    expect(second.version).toBe(2);
    expect(second.updatedBy).toBe("admin-2");
    expect(second.createdBy).toBe("admin-1");

    const latest = store.resolveForJudging("p-managed-sum");
    expect(latest?.version).toBe(2);
    expect(latest?.tests.find((test) => test.id === "private")?.expectedOutput).toBe("31");

    const original = store.resolveVersion("p-managed-sum", 1);
    expect(original?.version).toBe(1);
    expect(original?.tests.find((test) => test.id === "private")?.expectedOutput).toBe("30");
    expect(store.resolveVersion("p-managed-sum", 99)).toBeNull();
  });

  it("keeps historical revisions judging-capable even after unpublishing", () => {
    const store = new ProblemStore();
    store.create(baseProblem(), "admin-1");
    store.update("p-managed-sum", { published: false }, "admin-1");

    expect(store.resolveForJudging("p-managed-sum")).toBeNull();
    expect(store.list()).toHaveLength(0);
    expect(store.list({ includeUnpublished: true })).toHaveLength(1);
    // Admin rejudge may still use the revision that was valid at submission time.
    expect(store.resolveVersion("p-managed-sum", 1)?.tests).toHaveLength(2);
    expect(store.resolveVersion("p-managed-sum", 2)?.tests).toHaveLength(2);
  });

  it("validates scoring: subtask references and total points cannot exceed maxPoints", () => {
    const store = new ProblemStore();
    expect(() =>
      store.create(
        baseProblem({
          subtasks: [
            { id: "bad", nameVi: "Sai", points: 10, testCaseIds: ["missing-test"] },
          ],
        }),
        "admin-1",
      ),
    ).toThrow(ProblemStoreError);

    expect(() =>
      store.create(
        baseProblem({
          maxPoints: 50,
          subtasks: [
            { id: "all", nameVi: "Toan bo", points: 100, testCaseIds: ["sample", "private"] },
          ],
        }),
        "admin-1",
      ),
    ).toThrow(/vuot qua maxPoints/);
    expect(store.size).toBe(0);
  });

  it("rejects duplicate ids and invalid difficulty", () => {
    const store = new ProblemStore();
    store.create(baseProblem(), "admin-1");
    expect(() => store.create(baseProblem(), "admin-1")).toThrow(/da ton tai/);
    expect(() =>
      store.create(baseProblem({ id: "p-other", difficulty: "nightmare" }), "admin-1"),
    ).toThrow(/difficulty/);
  });

  it("persists current problems and version history across restarts", () => {
    const filePath = tempFile();
    const store = new ProblemStore({ filePath });
    store.create(baseProblem(), "admin-1");
    store.update("p-managed-sum", { titleVi: "Tong hai so (v2)" }, "admin-1");
    expect(store.persistenceError).toBeUndefined();

    const reloaded = new ProblemStore({ filePath });
    expect(reloaded.persistenceError).toBeUndefined();
    expect(reloaded.get("p-managed-sum")?.titleVi).toBe("Tong hai so (v2)");
    expect(reloaded.resolveVersion("p-managed-sum", 1)?.version).toBe(1);
    expect(reloaded.get("p-managed-sum")?.version).toBe(2);
  });

  it("falls back to built-in problems only when no managed revision matches", () => {
    const store = new ProblemStore();
    expect(resolveJudgingProblem(store, "p-sum-ab")?.version).toBe(1);
    expect(resolveJudgingProblem(store, "does-not-exist")).toBeNull();

    // A managed problem shadows the built-in id for new submissions.
    store.create(
      baseProblem({
        id: "p-sum-ab",
        tests: [
          { id: "only", name: "Mau", input: "2 3\n", expectedOutput: "5", hidden: false },
        ],
        subtasks: [{ id: "all", nameVi: "Toan bo", points: 100, testCaseIds: ["only"] }],
      }),
      "admin-1",
    );
    expect(resolveJudgingProblem(store, "p-sum-ab")?.tests).toHaveLength(1);
    expect(resolveJudgingProblem(store, "p-sum-ab", 1)?.tests).toHaveLength(1);
    // Version 1 is ambiguous between managed v1 and built-in; managed wins because it
    // represents the published catalog revision at submission time.
    expect(resolveJudgingProblem(store, "p-sum-ab", 2)).toBeNull();
  });
});
