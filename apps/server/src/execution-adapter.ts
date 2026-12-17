import type { ExecuteRequest, ExecuteResult } from "@platform/shared-types";
import { executeRemote, JudgeInputError } from "./judge.ts";
import { getLanguage } from "./language-registry.ts";

/**
 * Adapter boundary: resolve language -> validate -> execute in isolated-ish subprocess.
 * Real isolation (container/nsjail/firecracker) is selected by JUDGE_ISOLATION and
 * must be configured at deployment; this adapter refuses to claim isolation it does not have.
 */
export interface ExecutionAdapter {
  readonly name: string;
  execute(request: ExecuteRequest): Promise<ExecuteResult>;
}

export class LocalSubprocessAdapter implements ExecutionAdapter {
  readonly name = "local-subprocess";
  async execute(request: ExecuteRequest): Promise<ExecuteResult> {
    // Resolve language for validation/availability (throws on unknown).
    const lang = getLanguage(request.language ?? "cpp17");
    if (!lang.available) throw new JudgeInputError(`Runtime unavailable for ${lang.id}: ${lang.note ?? "not found"}`);
    // Security note: local subprocess is NOT a secure sandbox.
    return executeRemote(request);
  }
}

export function selectExecutionAdapter(env: Record<string, string | undefined> = process.env): ExecutionAdapter {
  const mode = (env.JUDGE_ISOLATION ?? "local-subprocess").trim();
  if (mode === "local-subprocess" || mode === "none" || mode === "") {
    return new LocalSubprocessAdapter();
  }
  // Explicitly refuse unknown/unsafe claims.
  throw new Error(
    `JUDGE_ISOLATION=${mode} is not configured. Supported: local-subprocess. ` +
      `Do not claim sandbox security without a verified container/nsjail runtime.`,
  );
}
