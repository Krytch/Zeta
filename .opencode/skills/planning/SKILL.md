---
name: planning
description: "Use before non-trivial coding tasks involving multiple files, modules, dependencies, or uncertain implementation steps. Produces an executable, verifiable plan."
---

# Planning

## Procedure
1. Inspect `AGENTS.md`, README, package manifests, build scripts, tests, and relevant source files.
2. Map the requested behavior to concrete files, symbols, and data flows. Do not assume filenames.
3. Break work into vertical, independently verifiable tasks. Each task starts with a verb and names expected files or outputs.
4. Order tasks by dependency. Identify migrations, compatibility risks, and irreversible operations.
5. Define a verification command for each meaningful task before editing.
6. Keep each phase small enough to review. Avoid broad rewrites when a narrow patch is sufficient.
7. Track completed, blocked, and remaining work. Update the plan when evidence changes it.

## Plan format
- Objective
- Repository facts
- Assumptions
- Tasks: action, files, dependency, verification
- Risks and rollback
- Definition of done

## Guardrails
- Do not claim a task is complete because its code was written.
- Do not create elaborate planning files for trivial changes.
- Do not silently expand scope.
