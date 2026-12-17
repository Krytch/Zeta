---
name: repo-analysis
description: "Use at the start of work in an unfamiliar repository, before editing code, or when diagnosing behavior spanning multiple modules."
---

# Repository Analysis

## Procedure
1. Read repository-level instructions (`AGENTS.md`, `CLAUDE.md`, `README`, contribution guides).
2. Identify language, frameworks, package managers, runtime versions, entry points, build/test/lint commands.
3. Inspect directory structure and trace the relevant feature from entry point through state, service, persistence, and UI/API boundaries.
4. Search for existing abstractions and patterns before creating new ones.
5. Inspect recent relevant commits or blame only when history can clarify intent.
6. Record verified facts with file paths and symbol names. Mark uncertain inferences explicitly.
7. Identify tests, fixtures, generated files, and code ownership boundaries relevant to the change.

## Output
A concise repository map, relevant files, existing conventions, commands, and unknowns.

## Guardrails
- Do not infer behavior from filenames alone.
- Do not read or print secret values from `.env`, credentials, or private keys. Identify variable names without exposing values.
- Do not modify files during analysis unless explicitly asked.
