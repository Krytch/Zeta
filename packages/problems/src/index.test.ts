import { describe, expect, it } from "vitest";
import { BUILTIN_PROBLEMS, hintsForProblem } from "./index";

describe("builtin problems", () => {
  it("has at least 65 cpp problems with >= 10 deterministic tests each", () => {
    const cpp = BUILTIN_PROBLEMS.filter((p) => (p.language ?? "cpp") === "cpp");
    expect(cpp.length).toBeGreaterThanOrEqual(65);
    const ids = new Set<string>();
    for (const p of BUILTIN_PROBLEMS) {
      expect(p.id).toMatch(/^p-/);
      expect(ids.has(p.id)).toBe(false);
      ids.add(p.id);
      expect(p.titleVi.trim().length).toBeGreaterThan(0);
      expect(p.statementVi.trim().length).toBeGreaterThan(0);
      expect(p.inputVi.trim().length).toBeGreaterThan(0);
      expect(p.outputVi.trim().length).toBeGreaterThan(0);
      expect(["starter", "easy", "medium"]).toContain(p.difficulty);
      expect(p.tags.length).toBeGreaterThan(0);
      expect(p.tests.length).toBeGreaterThanOrEqual(10);
      const testIds = new Set(p.tests.map((t) => t.id));
      expect(testIds.size).toBe(p.tests.length);
      for (const t of p.tests) {
        expect(typeof t.input).toBe("string");
        expect(typeof t.expectedOutput).toBe("string");
        expect(t.name.trim().length).toBeGreaterThan(0);
      }
      if ((p.language ?? "cpp") === "cpp") {
        expect(p.sampleCodeCpp17).toContain("int main");
      } else {
        expect(p.language).toBe("python");
        expect((p.sampleCodePython ?? "").trim().length).toBeGreaterThan(0);
      }
    }
  });

  it("has python starter problems in a separate mode", () => {
    const py = BUILTIN_PROBLEMS.filter((p) => p.language === "python");
    expect(py.length).toBeGreaterThanOrEqual(5);
    for (const p of py) {
      expect(p.tags).toContain("python");
      expect(p.tests.length).toBeGreaterThanOrEqual(10);
      expect(p.sampleCodePython).toBeTruthy();
    }
  });

  it("keeps hints inside the selected language", () => {
    for (const problem of BUILTIN_PROBLEMS) {
      const hints = hintsForProblem(problem);
      expect(hints.length).toBeGreaterThan(0);
      for (const hint of hints) {
        expect(hint.concept.trim().length).toBeGreaterThan(0);
        expect(hint.noteVi.trim().length).toBeGreaterThan(0);
        if (!hint.lessonId) continue;
        if (problem.language === "python") expect(hint.lessonId).toMatch(/^py-/);
        else expect(hint.lessonId).not.toMatch(/^py-/);
      }
    }
  });
});
