import type { ExecuteRequest, ExecuteResult } from "@platform/shared-types";
import { executeRemote } from "./judge.ts";
import { getLanguage } from "./language-registry.ts";
import { JudgeInputError } from "./judge.ts";

export interface CompileAdapter {
  compileAndRun(request: ExecuteRequest): Promise<ExecuteResult>;
}

/**
 * Compilation is delegated to the existing per-language executor (judge.ts) which already
 * handles C++ compile+run and Python syntax-check+run with time/output limits and cleanup.
 * This wrapper gives the pipeline a named boundary so a containerized compiler can replace it.
 */
export class LocalCompileAdapter implements CompileAdapter {
  async compileAndRun(request: ExecuteRequest): Promise<ExecuteResult> {
    const lang = getLanguage(request.language ?? "cpp17");
    if (!lang.available) throw new JudgeInputError(`Runtime unavailable for ${lang.id}: ${lang.note ?? "not found"}`);
    return executeRemote(request);
  }
}
