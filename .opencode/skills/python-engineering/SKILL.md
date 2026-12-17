---
name: python-engineering
description: "Use for Python applications, scripts, automation, APIs, data pipelines, typing, packaging, and debugging."
---

# Python Engineering

## Procedure
1. Detect Python version, operating system, package manager, virtual environment, and project conventions.
2. Use the project's pinned version. For new projects, choose a supported version compatible with dependencies.
3. Keep environments isolated; never modify system Python or delete environments without explicit authorization.
4. Prefer clear functions, pathlib, context managers, dataclasses when useful, and explicit exceptions.
5. Add type hints at stable interfaces; validate external input at boundaries.
6. Use logging rather than print for application diagnostics. Never log secrets or sensitive payloads.
7. Handle files, subprocesses, and network resources with deterministic cleanup and timeouts.
8. Add tests and lint/type checks matching the project.

## Guardrails
- Do not run destructive shell commands without explaining scope and obtaining approval when needed.
- Do not assume `python`, `python3`, and `py` resolve to the same interpreter on Windows.
- Do not swallow exceptions or use broad `except` without a reason.
