---
name: documentation
description: "Use when writing or updating README files, architecture notes, API docs, tutorials, changelogs, and developer onboarding material."
---

# Documentation

## Procedure
1. Identify the intended reader and task they need to complete.
2. Verify every technical claim against the current code, configuration, or authoritative source.
3. Prefer task-oriented structure: prerequisites, steps, expected output, troubleshooting.
4. Keep examples executable and version-aware.
5. Document environment variables by name and purpose, never by secret value.
6. Include failure cases and recovery steps where relevant.
7. Update docs in the same change as behavior or API changes.
8. Remove stale instructions rather than layering contradictory notes.

## Guardrails
Do not invent commands, features, compatibility, or performance claims. Mark unverified behavior explicitly.
