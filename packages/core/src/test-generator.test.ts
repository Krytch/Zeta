import { describe, expect, it } from "vitest";
import { generateConstraintTests, generateTestsFromProblem } from "./test-generator";

describe("constraint-based test generator", () => {
  it("generates reproducible int-array tests within constraints", () => {
    const first = generateConstraintTests({
      kind: "int-array",
      mode: "random",
      minN: 3,
      maxN: 6,
      minVal: 10,
      maxVal: 20,
      count: 4,
      seed: 42,
    });
    const second = generateConstraintTests({
      kind: "int-array",
      mode: "random",
      minN: 3,
      maxN: 6,
      minVal: 10,
      maxVal: 20,
      count: 4,
      seed: 42,
    });

    expect(first).toEqual(second);
    expect(first).toHaveLength(4);
    for (const tc of first) {
      const [nLine, arrLine] = tc.input.trim().split("\n");
      const n = Number(nLine);
      const nums = (arrLine ?? "").trim().split(/\s+/).map(Number);
      expect(n).toBeGreaterThanOrEqual(3);
      expect(n).toBeLessThanOrEqual(6);
      expect(nums).toHaveLength(n);
      for (const v of nums) {
        expect(v).toBeGreaterThanOrEqual(10);
        expect(v).toBeLessThanOrEqual(20);
      }
    }
  });

  it("generates boundary int-pair and special string tests", () => {
    const pairs = generateConstraintTests({
      kind: "int-pair",
      mode: "boundary",
      minVal: -5,
      maxVal: 5,
      count: 3,
    });
    expect(pairs[0]?.input.trim()).toBe("-5 -5");
    expect(pairs[1]?.input.trim()).toBe("5 5");

    const strings = generateConstraintTests({
      kind: "string",
      mode: "special",
      minN: 4,
      maxN: 4,
      count: 2,
    });
    expect(strings[0]?.input.trim()).toBe("aaaa");
    expect(strings[1]?.input.trim()).toBe("abab");
  });

  it("infers input grammar from a problem's existing tests", () => {
    const pairProblem = {
      id: "sum-ab",
      tags: ["io", "math"],
      tests: [
        { id: "t1", name: "1", input: "3 5\n", expectedOutput: "8" },
        { id: "t2", name: "2", input: "-10 20\n", expectedOutput: "10" },
      ],
    };
    const generated = generateTestsFromProblem(pairProblem, "boundary", 2, 7);
    expect(generated).toHaveLength(2);
    expect(generated[0]?.input.trim().split(/\s+/)).toHaveLength(2);

    const singleProblem = {
      id: "square",
      tags: ["math"],
      tests: [{ id: "t1", name: "1", input: "5\n", expectedOutput: "25" }],
    };
    const singleGen = generateTestsFromProblem(singleProblem, "random", 2, 7);
    expect(singleGen[0]?.input.trim().split(/\s+/)).toHaveLength(1);
  });
});
