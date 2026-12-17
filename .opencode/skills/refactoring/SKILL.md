---
name: refactoring
description: "Use when restructuring code while preserving externally observable behavior and public contracts."
---

# Safe Refactoring

## Procedure
1. Define behavior that must remain unchanged, including public APIs and persistence formats.
2. Establish a baseline: existing tests, representative outputs, performance-sensitive cases.
3. Identify one structural improvement and its scope.
4. Refactor in small steps without mixing unrelated feature changes.
5. Preserve compatibility or provide an explicit migration plan.
6. Run tests after each step; add characterization tests where behavior is poorly documented.
7. Compare outputs and relevant performance before/after.
8. Review the final diff for accidental behavior changes.

## Guardrails
- Do not refactor and redesign simultaneously unless explicitly requested.
- Do not rename public symbols or alter schemas casually.
- Avoid abstraction for hypothetical future needs.
- Stop if the safety net is inadequate; improve tests before proceeding.
