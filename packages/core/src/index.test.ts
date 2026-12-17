import { describe, expect, it } from "vitest";
import { buildJudgeTestResult, scoreJudgeResults, verdictFromRun } from "./index";

const compileOk = {
  ok: true,
  exitCode: 0,
  stdout: "",
  stderr: "",
  diagnostics: [],
  durationMs: 10,
  timedOut: false,
  cancelled: false,
  truncated: false,
  cacheHit: false,
};

const compileFail = { ...compileOk, ok: false, exitCode: 1, stderr: "error" };

describe("verdictFromRun", () => {
  it("returns CE when compile fails", () => {
    expect(verdictFromRun({ compile: compileFail, run: null })).toBe("CE");
  });

  it("returns AC for matching output", () => {
    expect(
      verdictFromRun({
        compile: compileOk,
        run: {
          ok: true,
          exitCode: 0,
          stdout: "42\n",
          stderr: "",
          durationMs: 1,
          timedOut: false,
          cancelled: false,
          truncated: false,
        },
        expectedOutput: "42",
      }),
    ).toBe("AC");
  });

  it("returns WA for mismatch", () => {
    expect(
      verdictFromRun({
        compile: compileOk,
        run: {
          ok: true,
          exitCode: 0,
          stdout: "41\n",
          stderr: "",
          durationMs: 1,
          timedOut: false,
          cancelled: false,
          truncated: false,
        },
        expectedOutput: "42",
      }),
    ).toBe("WA");
  });

  it("returns TLE", () => {
    expect(
      verdictFromRun({
        compile: compileOk,
        run: {
          ok: false,
          exitCode: null,
          stdout: "",
          stderr: "",
          durationMs: 1000,
          timedOut: true,
          cancelled: false,
          truncated: false,
        },
        expectedOutput: "42",
      }),
    ).toBe("TLE");
  });
});

describe("scoreJudgeResults", () => {
  const runFailure = {
    ok: false,
    exitCode: 1,
    stdout: "",
    stderr: "boom",
    durationMs: 1,
    timedOut: false,
    cancelled: false,
    truncated: false,
  };

  it("computes percent score", () => {
    const r1 = buildJudgeTestResult(
      { id: "t1", name: "t1", input: "", expectedOutput: "1" },
      compileOk,
      {
        ok: true,
        exitCode: 0,
        stdout: "1",
        stderr: "",
        durationMs: 1,
        timedOut: false,
        cancelled: false,
        truncated: false,
      },
    );
    const r2 = buildJudgeTestResult(
      { id: "t2", name: "t2", input: "", expectedOutput: "2" },
      compileOk,
      {
        ok: true,
        exitCode: 0,
        stdout: "x",
        stderr: "",
        durationMs: 1,
        timedOut: false,
        cancelled: false,
        truncated: false,
      },
    );
    const summary = scoreJudgeResults(compileOk, [r1, r2]);
    expect(summary.verdict).toBe("WA");
    expect(summary.passed).toBe(1);
    expect(summary.total).toBe(2);
    expect(summary.scorePercent).toBe(50);
  });

  it("awards proportional partial points inside a subtask", () => {
    const pass = buildJudgeTestResult(
      { id: "t1", name: "t1", input: "", expectedOutput: "1" },
      compileOk,
      { ...runFailure, ok: true, exitCode: 0, stdout: "1", stderr: "" },
    );
    const fail = buildJudgeTestResult(
      { id: "t2", name: "t2", input: "", expectedOutput: "2" },
      compileOk,
      { ...runFailure, ok: true, exitCode: 0, stdout: "x", stderr: "" },
    );
    const summary = scoreJudgeResults(
      compileOk,
      [pass, fail],
      [{ id: "sub1", nameVi: "Subtask 1", points: 50, testCaseIds: ["t1", "t2"], partial: true }],
    );
    expect(summary.verdict).toBe("WA");
    expect(summary.subtasks?.[0]?.earnedPoints).toBe(25);
    expect(summary.scorePercent).toBe(50);
  });

  it("blocks dependent subtasks when a prerequisite is unsolved", () => {
    const pass = buildJudgeTestResult(
      { id: "t1", name: "t1", input: "", expectedOutput: "1" },
      compileOk,
      { ...runFailure, ok: true, exitCode: 0, stdout: "1", stderr: "" },
    );
    const fail = buildJudgeTestResult(
      { id: "t2", name: "t2", input: "", expectedOutput: "2" },
      compileOk,
      { ...runFailure, ok: true, exitCode: 0, stdout: "x", stderr: "" },
    );
    const summary = scoreJudgeResults(compileOk, [pass, fail], [
      { id: "a", nameVi: "A", points: 50, testCaseIds: ["t2"] },
      { id: "b", nameVi: "B", points: 50, testCaseIds: ["t1"], dependsOn: ["a"] },
    ]);
    expect(summary.subtasks?.[0]?.earnedPoints).toBe(0);
    expect(summary.subtasks?.[1]?.earnedPoints).toBe(0);
    expect(summary.subtasks?.[1]?.blockedBy).toEqual(["a"]);
    expect(summary.scorePercent).toBe(0);
  });

  it("supports custom checker fractions and PARTIAL verdicts", () => {
    const first = {
      ...buildJudgeTestResult(
        { id: "t1", name: "t1", input: "", expectedOutput: "1" },
        compileOk,
        { ...runFailure, ok: true, exitCode: 0, stdout: "1", stderr: "" },
      ),
      scoreFraction: 1,
    };
    const second = {
      ...buildJudgeTestResult(
        { id: "t2", name: "t2", input: "", expectedOutput: "2" },
        compileOk,
        { ...runFailure, ok: true, exitCode: 0, stdout: "2", stderr: "" },
      ),
      scoreFraction: 0.5,
    };
    const summary = scoreJudgeResults(compileOk, [first, second]);
    expect(summary.verdict).toBe("PARTIAL");
    expect(summary.scorePercent).toBe(75);
    expect(summary.passed).toBe(1);
  });

  it("reports MLE and rejects subtask totals above the maximum", () => {
    const mle = {
      ...buildJudgeTestResult(
        { id: "t1", name: "t1", input: "", expectedOutput: "1" },
        compileOk,
        { ...runFailure, timedOut: false },
      ),
      verdict: "MLE" as const,
    };
    expect(scoreJudgeResults(compileOk, [mle]).verdict).toBe("MLE");
    expect(() =>
      scoreJudgeResults(
        compileOk,
        [mle],
        [
          { id: "a", nameVi: "A", points: 60, testCaseIds: ["t1"] },
          { id: "b", nameVi: "B", points: 60, testCaseIds: ["t1"] },
        ],
        { maxPoints: 100 },
      ),
    ).toThrow(/vượt quá/);
  });
});
