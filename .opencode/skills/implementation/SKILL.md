---
name: implementation
description: "Use when implementing a feature or change after requirements and scope are sufficiently clear. Enforces repository conventions and minimal, maintainable changes."
---

# Implementation

## Procedure
1. Confirm acceptance criteria and inspect local conventions.
2. Identify the smallest coherent change that satisfies the requirement.
3. Reuse existing abstractions where appropriate; avoid speculative frameworks and unnecessary dependencies.
4. Implement one vertical slice at a time.
5. Keep boundaries explicit: input validation, domain logic, I/O, persistence, and presentation.
6. Handle expected errors deliberately. Preserve useful error context without leaking secrets.
7. Add or update tests alongside behavior changes.
8. Run targeted formatting, linting, type checks, and tests after each meaningful slice.
9. Review the diff for unrelated edits, dead code, debug output, and accidental generated files.

## Quality bar
- Correctness before cleverness.
- Explicit types and invariants where the language supports them.
- No placeholder implementations disguised as complete features.
- No swallowed exceptions or fake success responses.
- No hard-coded credentials, environment-specific paths, or unexplained magic values.

## Final report
Summarize behavior changed, important files, commands actually run, results, and remaining limitations.
