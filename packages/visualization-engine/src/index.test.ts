import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  VISUALIZERS,
  VISUALIZER_CATEGORIES,
  VisualizationInputError,
  buildVisualization,
  getVisualizer,
  type AlgorithmTrace,
  type TraceFrame,
} from "./index";

function framesOf(id: string, input?: string): readonly TraceFrame[] {
  return buildVisualization(id, input).trace.frames;
}

function lastArray(trace: AlgorithmTrace, label: string): number[] {
  const frame = trace.frames[trace.frames.length - 1];
  const target = frame?.arrays.find((item) => item.label === label);
  if (!target) throw new Error(`missing array ${label}`);
  return target.cells.map((cell) => cell.value);
}

function finalVar(trace: AlgorithmTrace, name: string): string | undefined {
  const frame = trace.frames[trace.frames.length - 1];
  return frame?.variables.find((variable) => variable.name === name)?.value;
}

function bruteKnapsack(
  capacity: number,
  weights: readonly number[],
  values: readonly number[],
): number {
  let best = 0;
  const n = weights.length;
  for (let mask = 0; mask < 1 << n; mask += 1) {
    let weight = 0;
    let value = 0;
    for (let i = 0; i < n; i += 1) {
      if (mask & (1 << i)) {
        weight += weights[i] ?? 0;
        value += values[i] ?? 0;
      }
    }
    if (weight <= capacity) best = Math.max(best, value);
  }
  return best;
}

function referenceLis(values: readonly number[]): number {
  const dp = values.map(() => 1);
  for (let i = 0; i < values.length; i += 1) {
    for (let j = 0; j < i; j += 1) {
      if ((values[j] ?? 0) < (values[i] ?? 0)) {
        dp[i] = Math.max(dp[i] ?? 1, (dp[j] ?? 1) + 1);
      }
    }
  }
  return Math.max(...dp);
}

describe("visualizer registry", () => {
  it("exposes unique, categorised definitions with valid metadata", () => {
    const ids = VISUALIZERS.map((item) => item.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(VISUALIZERS.length).toBeGreaterThanOrEqual(15);
    for (const definition of VISUALIZERS) {
      expect(VISUALIZER_CATEGORIES).toContain(definition.category);
      expect(definition.titleVi.length).toBeGreaterThan(0);
      expect(definition.descriptionVi.length).toBeGreaterThan(10);
      expect(definition.code).toContain("(");
      expect(definition.complexityVi.length).toBeGreaterThan(3);
      expect(getVisualizer(definition.id)).toBe(definition);
    }
  });

  it("builds every default input and keeps code lines in range", () => {
    for (const definition of VISUALIZERS) {
      const visualization = buildVisualization(definition.id);
      const { frames, code } = visualization.trace;
      const lineCount = code.split("\n").length;
      expect(frames.length).toBeGreaterThan(3);
      frames.forEach((frame, index) => {
        expect(frame.index).toBe(index);
        expect(frame.codeLine).toBeGreaterThanOrEqual(1);
        expect(frame.codeLine).toBeLessThanOrEqual(lineCount);
        expect(frame.actionVi.length).toBeGreaterThan(0);
        expect(frame.explanationVi.length).toBeGreaterThan(0);
      });
    }
  });

  it("rejects unknown algorithms and invalid inputs with a typed error", () => {
    expect(() => buildVisualization("nope")).toThrow(VisualizationInputError);
    expect(() => framesOf("bubble-sort", "1")).toThrow(VisualizationInputError);
    expect(() => framesOf("binary-search", "7 | 9 5 1")).toThrow(VisualizationInputError);
    expect(() => framesOf("bfs", "6 1 0 | 0 9")).toThrow(VisualizationInputError);
    expect(() => framesOf("sieve", "1000")).toThrow(VisualizationInputError);
    expect(() => framesOf("knapsack", "7 | 1 3 | 1")).toThrow(VisualizationInputError);
  });
});

describe("additional algorithm traces", () => {
  it("finds the largest non-empty subarray when every value is negative", () => {
    const trace = buildVisualization("maximum-subarray", "-8 -3 -5").trace;
    expect(finalVar(trace, "best")).toBe("-3");
  });
});

describe("sorting traces", () => {
  const cases: readonly { id: string; input: string; expected: number[] }[] = [
    { id: "bubble-sort", input: "5 1 4 2 8", expected: [1, 2, 4, 5, 8] },
    { id: "bubble-sort", input: "3 -1 3 0 2", expected: [-1, 0, 2, 3, 3] },
    { id: "selection-sort", input: "64 25 12 22 11", expected: [11, 12, 22, 25, 64] },
    { id: "insertion-sort", input: "12 11 13 5 6", expected: [5, 6, 11, 12, 13] },
    { id: "merge-sort", input: "38 27 43 3 9 82 10", expected: [3, 9, 10, 27, 38, 43, 82] },
    { id: "quick-sort", input: "10 7 8 9 1 5", expected: [1, 5, 7, 8, 9, 10] },
  ];
  for (const testCase of cases) {
    it(`${testCase.id} sorts ${testCase.input}`, () => {
      const visualization = buildVisualization(testCase.id, testCase.input);
      expect(lastArray(visualization.trace, "a")).toEqual(testCase.expected);
      expect(lastArray(visualization.trace, "a")).toEqual(
        [...testCase.input.match(/-?\d+/g)!.map(Number)].sort((a, b) => a - b),
      );
    });
  }

  it("marks the final frame as sorted and preserves element count", () => {
    for (const id of [
      "bubble-sort",
      "selection-sort",
      "insertion-sort",
      "merge-sort",
      "quick-sort",
    ]) {
      const visualization = buildVisualization(id);
      const finalFrame = visualization.trace.frames[visualization.trace.frames.length - 1];
      const cells = finalFrame?.arrays.find((item) => item.label === "a")?.cells ?? [];
      expect(cells.length).toBeGreaterThanOrEqual(2);
      expect(cells.every((cell) => cell.state === "sorted")).toBe(true);
    }
  });
});

describe("search traces", () => {
  it("finds the target and reports its real index", () => {
    const values = [1, 3, 5, 7, 9, 11];
    for (const target of values) {
      const trace = buildVisualization("binary-search", `${target} | ${values.join(" ")}`).trace;
      expect(finalVar(trace, "result")).toBe(String(values.indexOf(target)));
    }
    const missing = buildVisualization("binary-search", "4 | 1 3 5 7 9 11").trace;
    expect(finalVar(missing, "result")).toBe("-1");
  });

  it("linear search scans unsorted input correctly", () => {
    const trace = buildVisualization("linear-search", "9 | 4 1 9 2 7").trace;
    expect(finalVar(trace, "result")).toBe("2");
    const miss = buildVisualization("linear-search", "8 | 4 1 9 2 7").trace;
    expect(finalVar(miss, "result")).toBe("-1");
  });

  it("two pointers reports a genuinely matching pair", () => {
    const input = "9 | 1 2 4 5 7 11";
    const values = [1, 2, 4, 5, 7, 11];
    const trace = buildVisualization("two-pointers", input).trace;
    const result = finalVar(trace, "result");
    expect(result).toMatch(/^\(\d+, \d+\)$/);
    const match = result?.match(/(\d+), (\d+)/);
    if (match) {
      const left = Number(match[1]);
      const right = Number(match[2]);
      expect(values[left]! + values[right]!).toBe(9);
    }
    const none = buildVisualization("two-pointers", "100 | 1 2 4 5 7 11").trace;
    expect(finalVar(none, "result")).toBe("(-1, -1)");
  });
});

describe("graph traces", () => {
  const input = "6 6 0 | 0 1  0 2  1 3  2 3  3 4  4 5";

  it("BFS computes shortest-path distances", () => {
    const trace = buildVisualization("bfs", input).trace;
    expect(finalVar(trace, "dist[0]")).toBe("0");
    expect(finalVar(trace, "dist[1]")).toBe("1");
    expect(finalVar(trace, "dist[2]")).toBe("1");
    expect(finalVar(trace, "dist[3]")).toBe("2");
    expect(finalVar(trace, "dist[4]")).toBe("3");
    expect(finalVar(trace, "dist[5]")).toBe("4");
  });

  it("DFS visits every connected node", () => {
    const trace = buildVisualization("dfs", input).trace;
    const finalFrame = trace.frames[trace.frames.length - 1];
    expect(finalFrame?.graph?.nodes.every((node) => node.state === "visited")).toBe(true);
  });

  it("rejects malformed edge lists", () => {
    expect(() => framesOf("bfs", "3 2 0 | 0 1")).toThrow(VisualizationInputError);
    expect(() => framesOf("dfs", "3 1 5 | 0 1")).toThrow(VisualizationInputError);
  });
});

describe("dynamic programming and data structures", () => {
  it("knapsack matches brute force on several inputs", () => {
    const cases = [
      { input: "7 | 1 3 4 5 | 1 4 5 7", capacity: 7, weights: [1, 3, 4, 5], values: [1, 4, 5, 7] },
      { input: "5 | 2 3 4 | 3 4 5", capacity: 5, weights: [2, 3, 4], values: [3, 4, 5] },
      { input: "4 | 4 1 3 | 10 2 4", capacity: 4, weights: [4, 1, 3], values: [10, 2, 4] },
    ];
    for (const testCase of cases) {
      const trace = buildVisualization("knapsack", testCase.input).trace;
      const expected = bruteKnapsack(testCase.capacity, testCase.weights, testCase.values);
      expect(finalVar(trace, "answer")).toBe(String(expected));
    }
  });

  it("LIS matches the O(n^2) reference", () => {
    for (const input of ["10 9 2 5 3 7 101 18", "3 3 3", "1 2 3 4 5", "5 4 3 2 1"]) {
      const values = input.match(/-?\d+/g)!.map(Number);
      const trace = buildVisualization("lis", input).trace;
      expect(finalVar(trace, "answer")).toBe(String(referenceLis(values)));
    }
  });

  it("sieve returns exactly the primes up to n", () => {
    const n = 50;
    const expected = Array.from({ length: n + 1 }, (_, value) => value).filter((value) => {
      if (value < 2) return false;
      for (let d = 2; d * d <= value; d += 1) if (value % d === 0) return false;
      return true;
    });
    const trace = buildVisualization("sieve", String(n)).trace;
    const finalFrame = trace.frames[trace.frames.length - 1];
    const values = finalFrame?.arrays[0]?.cells ?? [];
    const primes = values.filter((cell) => cell.state === "found").map((cell) => cell.index);
    expect(primes).toEqual(expected);
  });

  it("Euclid computes the real gcd", () => {
    for (const [a, b] of [
      [252, 105],
      [17, 5],
      [48, 18],
      [0, 9],
    ] as const) {
      const trace = buildVisualization("euclid", `${a} ${b}`).trace;
      const expected = (() => {
        let x = Math.abs(a);
        let y = Math.abs(b);
        while (y !== 0) [x, y] = [y, x % y];
        return x;
      })();
      expect(finalVar(trace, "gcd")).toBe(String(expected));
    }
  });

  it("Fenwick prefix query matches a direct sum", () => {
    const values = [1, 2, 3, 4, 5];
    const trace = buildVisualization("fenwick", `${values.join(" ")} | 3`).trace;
    const expected = values.slice(0, 3).reduce((sum, value) => sum + value, 0);
    expect(finalVar(trace, "answer")).toBe(String(expected));
  });
});

const cxx = process.env.CXX ?? "g++";
const cxxAvailable = spawnSync(cxx, ["--version"], { stdio: "ignore" }).status === 0;

function compileSnippet(id: string, code: string): void {
  const directory = mkdtempSync(join(tmpdir(), "cp-visualizer-"));
  const source = join(directory, `${id}.cpp`);
  try {
    writeFileSync(
      source,
      `#include <bits/stdc++.h>\nusing namespace std;\n\n${code}\n\nint main() { return 0; }\n`,
      "utf8",
    );
    execFileSync(cxx, ["-std=c++17", "-fsyntax-only", source], {
      encoding: "utf8",
      stdio: "pipe",
    });
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

describe("visualizer snippets", () => {
  it("compiles every displayed C++17 snippet with a real toolchain", () => {
    if (!cxxAvailable) return;
    for (const definition of VISUALIZERS) compileSnippet(definition.id, definition.code);
  }, 120_000);
});
