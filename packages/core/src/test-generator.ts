import type { TestCase } from "@platform/shared-types";

export type TestGeneratorMode = "random" | "boundary" | "special";
export type TestGeneratorKind = "int-pair" | "int-array" | "string";

export interface TestGeneratorSpec {
  kind: TestGeneratorKind;
  mode: TestGeneratorMode;
  minN?: number;
  maxN?: number;
  minVal?: number;
  maxVal?: number;
  count?: number;
  seed?: number;
}

/** Deterministic Mulberry32 PRNG for reproducible test generation. */
function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randInt(rng: () => number, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

function validateSpec(spec: TestGeneratorSpec): {
  minN: number;
  maxN: number;
  minVal: number;
  maxVal: number;
  count: number;
  seed: number;
} {
  const minN = Math.max(1, Math.trunc(spec.minN ?? 1));
  const maxN = Math.max(minN, Math.trunc(spec.maxN ?? 10));
  const minVal = Math.trunc(spec.minVal ?? -100);
  const maxVal = Math.max(minVal, Math.trunc(spec.maxVal ?? 100));
  const count = Math.min(50, Math.max(1, Math.trunc(spec.count ?? 5)));
  const seed = Math.trunc(spec.seed ?? 20261210);
  return { minN, maxN, minVal, maxVal, count, seed };
}

/**
 * Generates constraint-validated test cases (random, boundary, or special patterns).
 * Generated tests leave `expectedOutput` empty so users can run differential testing or custom stdin.
 */
export function generateConstraintTests(spec: TestGeneratorSpec): TestCase[] {
  const { minN, maxN, minVal, maxVal, count, seed } = validateSpec(spec);
  const rng = createRng(seed);
  const out: TestCase[] = [];

  for (let i = 0; i < count; i += 1) {
    let input = "";
    if (spec.kind === "int-pair") {
      if (spec.mode === "boundary") {
        const pairs: Array<[number, number]> = [
          [minVal, minVal],
          [maxVal, maxVal],
          [minVal, maxVal],
          [0 >= minVal && 0 <= maxVal ? 0 : minVal, 0 >= minVal && 0 <= maxVal ? 0 : maxVal],
          [maxVal, minVal],
        ];
        const [a, b] = pairs[i % pairs.length]!;
        input = `${a} ${b}\n`;
      } else if (spec.mode === "special") {
        const val = i % 2 === 0 ? minVal : maxVal;
        input = `${val} ${val}\n`;
      } else {
        input = `${randInt(rng, minVal, maxVal)} ${randInt(rng, minVal, maxVal)}\n`;
      }
    } else if (spec.kind === "int-array") {
      const n =
        spec.mode === "boundary"
          ? i === 0
            ? minN
            : maxN
          : randInt(rng, minN, maxN);
      const arr: number[] = [];
      for (let j = 0; j < n; j += 1) {
        if (spec.mode === "boundary") {
          arr.push(j % 2 === 0 ? minVal : maxVal);
        } else if (spec.mode === "special") {
          if (i % 3 === 0) arr.push(minVal + (j % Math.max(1, maxVal - minVal + 1))); // sorted-like
          else if (i % 3 === 1) arr.push(maxVal - (j % Math.max(1, maxVal - minVal + 1))); // reverse-like
          else arr.push(minVal); // all-equal
        } else {
          arr.push(randInt(rng, minVal, maxVal));
        }
      }
      input = `${n}\n${arr.join(" ")}\n`;
    } else {
      const n = spec.mode === "boundary" ? (i === 0 ? minN : maxN) : randInt(rng, minN, maxN);
      const alphabet = "abcdefghijklmnopqrstuvwxyz";
      let s = "";
      for (let j = 0; j < n; j += 1) {
        if (spec.mode === "special") {
          s += i % 2 === 0 ? "a" : alphabet[j % 2]!;
        } else {
          s += alphabet[randInt(rng, 0, alphabet.length - 1)]!;
        }
      }
      input = `${s}\n`;
    }

    out.push({
      id: `gen-${spec.kind}-${spec.mode}-${seed}-${i + 1}`,
      name: `Gen ${spec.mode} #${i + 1}`,
      input,
      expectedOutput: "",
    });
  }

  return out;
}

export interface ProblemLike {
  id: string;
  tags: readonly string[];
  inputVi?: string;
  tests: readonly TestCase[];
}

/**
 * Infers the input grammar and numeric range from a problem's existing test suite
 * and tags, then generates valid random/boundary/special test inputs for that problem.
 */
export function generateTestsFromProblem(
  problem: ProblemLike,
  mode: TestGeneratorMode,
  count = 3,
  seed = 20261210,
): TestCase[] {
  const sampleLines = (problem.tests[0]?.input ?? "")
    .trim()
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const firstTokens = (sampleLines[0] ?? "").split(/\s+/).filter(Boolean);
  const allInts = problem.tests
    .flatMap((tc) => tc.input.trim().split(/\s+/))
    .map((tok) => (/^-?\d+$/.test(tok) ? Number(tok) : NaN))
    .filter((n) => Number.isFinite(n));

  const observedMin = allInts.length > 0 ? Math.min(...allInts) : -100;
  const observedMax = allInts.length > 0 ? Math.max(...allInts) : 100;

  let kind: TestGeneratorKind = "int-array";
  if (problem.tags.includes("string") || allInts.length === 0) {
    kind = "string";
  } else if (sampleLines.length === 1 && firstTokens.length === 2) {
    kind = "int-pair";
  } else if (sampleLines.length >= 2) {
    kind = "int-array";
  } else if (firstTokens.length === 1 && /^-?\d+$/.test(firstTokens[0] ?? "")) {
    kind = "int-pair";
  }

  const minN = 1;
  const maxN = Math.max(4, Math.min(20, sampleLines[1]?.split(/\s+/).length ?? 8));

  const generated = generateConstraintTests({
    kind,
    mode,
    minN,
    maxN,
    minVal: observedMin,
    maxVal: observedMax,
    count,
    seed,
  });

  // If the problem takes a single integer on 1 line, adapt int-pair output to 1 token.
  const isSingleInt = sampleLines.length === 1 && firstTokens.length === 1 && kind === "int-pair";
  return generated.map((tc, idx) => ({
    ...tc,
    id: `gen-${problem.id}-${mode}-${seed}-${idx + 1}`,
    name: `${problem.id} Â· ${mode} #${idx + 1}`,
    input: isSingleInt ? `${tc.input.trim().split(/\s+/)[0] ?? "0"}\n` : tc.input,
  }));
}

