---
name: verification
description: "Use before claiming work is complete, before handoff, or after any code-changing task. Verifies results using fresh command output."
---

# Verification Before Completion

## Gate: Identify → Run → Read → Verify → Claim

1. Identify the exact acceptance criteria and commands that can test them.
2. Run the relevant commands in the current workspace. Do not rely on remembered output from an earlier state.
3. Read complete exit status and relevant output. A command being launched is not proof it passed.
4. Verify the produced artifact or behavior directly where possible.
5. Check the final diff and repository status for unintended changes.
6. Claim only what the evidence supports.

## Required reporting
- Build: command and pass/fail/not run
- Tests: command, count/result, skipped tests
- Lint/typecheck: result
- Manual checks: exact behavior checked
- Limitations: unavailable tools, untested platforms, assumptions

## Prohibitions
Never fabricate test output, claim tests passed when they were not run, or describe a partial implementation as production-ready.
