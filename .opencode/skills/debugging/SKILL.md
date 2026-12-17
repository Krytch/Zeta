---
name: debugging
description: "Use when a bug, crash, incorrect output, flaky test, or unexpected behavior must be diagnosed. Requires evidence and root-cause analysis before patching."
---

# Debugging

## Iron rule
Do not propose a code fix until the failure is reproducible or the available evidence is sufficient to identify a root cause.

## Procedure
1. Capture the exact symptom, expected behavior, actual behavior, environment, and reproduction steps.
2. Reproduce with the smallest input or test case possible.
3. Read the complete error, stack trace, logs, and relevant code path. Identify the first meaningful failure, not merely the final symptom.
4. Form a falsifiable hypothesis. State what observation would confirm or reject it.
5. Change one variable at a time: input, environment, dependency, or code.
6. Trace data and control flow across boundaries. Check invariants, ownership, lifetime, concurrency, and error handling.
7. Add a regression test that fails before the fix.
8. Apply the smallest root-cause patch.
9. Run the regression test and relevant neighboring tests.
10. If three evidence-based attempts fail, stop guessing. Reassess assumptions and request missing logs or escalate.

## Output
- Reproduction
- Root cause with file/symbol evidence
- Minimal fix
- Regression test
- Verification results

## Anti-patterns
Random edits, changing multiple variables at once, suppressing errors, increasing timeouts without evidence, and declaring success without rerunning the reproducer.
