import { spawnSync } from "node:child_process";
import type { LanguageSpec } from "@platform/shared-types";

export interface ResolvedLanguage extends LanguageSpec {
  /** Absolute/command path resolved from env/PATH. */
  runtimePath: string;
  available: boolean;
  note?: string;
}

function canRun(command: string, args: readonly string[]): string | null {
  try {
    const r = spawnSync(command, [...args], { encoding: "utf8", timeout: 5000 });
    const out = `${r.stdout ?? ""}\n${r.stderr ?? ""}`.trim();
    if (r.error) return null;
    return out.split(/\r?\n/).find((l) => l.trim().length > 0) ?? "ok";
  } catch {
    return null;
  }
}

export function defaultLanguageSpecs(env: Record<string, string | undefined> = process.env): LanguageSpec[] {  return [
    {
      id: "cpp17",
      label: "C++17",
      family: "cpp",
      version: env.JUDGE_CPP17_VERSION ?? "c++17",
      sourceFileName: "main.cpp",
      compileCommand: [env.JUDGE_CPP_COMPILER ?? "g++", "-std=c++17", "-O2", "-pipe", "-o", "{out}", "{src}"],
      runCommand: ["{bin}"],
      profileIds: ["learning", "competitive", "strict", "custom"],
      enabled: env.JUDGE_ENABLE_CPP17 !== "false",
      sandboxRequired: true,
    },
    {
      id: "cpp20",
      label: "C++20",
      family: "cpp",
      version: env.JUDGE_CPP20_VERSION ?? "c++20",
      sourceFileName: "main.cpp",
      compileCommand: [env.JUDGE_CPP_COMPILER ?? "g++", "-std=c++20", "-O2", "-pipe", "-o", "{out}", "{src}"],
      runCommand: ["{bin}"],
      profileIds: ["learning", "competitive", "strict", "custom"],
      enabled: env.JUDGE_ENABLE_CPP20 !== "false",
      sandboxRequired: true,
    },
    {
      id: "python3",
      label: "Python 3",
      family: "python",
      version: env.JUDGE_PYTHON_VERSION ?? "3.x",
      sourceFileName: "main.py",
      runCommand: [env.JUDGE_PYTHON_BIN ?? "python", "-I", "{src}"],
      enabled: env.JUDGE_ENABLE_PYTHON3 !== "false",
      sandboxRequired: true,
    },
    {
      id: "java",
      label: "Java",
      family: "java",
      version: env.JUDGE_JAVA_VERSION ?? "17",
      sourceFileName: "Main.java",
      compileCommand: [env.JUDGE_JAVAC_BIN ?? "javac", "-d", "{outdir}", "{src}"],
      runCommand: [env.JUDGE_JAVA_BIN ?? "java", "-cp", "{outdir}", "Main"],
      enabled: env.JUDGE_ENABLE_JAVA !== "false",
      sandboxRequired: true,
    },
  ];
}

const PROBE_ENV_KEYS = [
  "JUDGE_CPP_COMPILER",
  "JUDGE_PYTHON_BIN",
  "JUDGE_JAVAC_BIN",
  "JUDGE_JAVA_BIN",
  "JUDGE_ENABLE_CPP17",
  "JUDGE_ENABLE_CPP20",
  "JUDGE_ENABLE_PYTHON3",
  "JUDGE_ENABLE_JAVA",
  "JUDGE_CPP17_VERSION",
  "JUDGE_CPP20_VERSION",
  "JUDGE_PYTHON_VERSION",
  "JUDGE_JAVA_VERSION",
] as const;

let cachedProbe: { key: string; languages: ResolvedLanguage[] } | null = null;

function probeKey(env: Record<string, string | undefined>): string {
  return PROBE_ENV_KEYS.map((key) => `${key}=${env[key] ?? ""}`).join("|");
}

export function resolveLanguages(env: Record<string, string | undefined> = process.env): ResolvedLanguage[] {
  const key = probeKey(env);
  if (cachedProbe?.key === key) return cachedProbe.languages;
  const languages = defaultLanguageSpecs(env).map((spec) => {
    let runtimePath = "";
    let available = false;
    let note: string | undefined;
    if (!spec.enabled) {
      note = "Disabled by server config";
    } else if (spec.family === "cpp") {
      runtimePath = spec.compileCommand?.[0] ?? "g++";
      const v = canRun(runtimePath, ["--version"]);
      available = !!v;
      note = v ?? "Compiler not found";
    } else if (spec.family === "python") {
      runtimePath = spec.runCommand[0] ?? "python";
      const v = canRun(runtimePath, ["--version"]);
      available = !!v;
      note = v ?? "Python runtime not found";
    } else {
      const javac = spec.compileCommand?.[0] ?? "javac";
      const java = spec.runCommand[0] ?? "java";
      runtimePath = java;
      const vj = canRun(javac, ["-version"]);
      const vr = canRun(java, ["-version"]);
      available = !!vj && !!vr;
      note = [vj ? `javac: ${vj}` : "javac not found", vr ? `java: ${vr}` : "java not found"].join("; ");
    }
    return { ...spec, runtimePath, available, ...(note ? { note } : {}) };
  });
  cachedProbe = { key, languages };
  return languages;
}

export function getLanguage(id: string, env: Record<string, string | undefined> = process.env): ResolvedLanguage {
  const found = resolveLanguages(env).find((l) => l.id === id);
  if (!found) throw new Error(`Unsupported language: ${id}`);
  return found;
}

