---
name: agent-orchestration
description: "Use when coordinating multiple AI agents, parallel coding tasks, delegated reviews, or multi-stage autonomous workflows."
---

# Agent Orchestration

## Principles
A coordinator owns the plan and integration. Specialists own bounded tasks. Parallelism is useful only when file ownership and interfaces are clear.

## Procedure
1. Decompose work into independent tasks with explicit inputs, outputs, acceptance criteria, and file ownership.
2. Assign one owner per overlapping file set. Avoid concurrent edits to the same files.
3. Give each agent only the context and tools needed for its task.
4. Require evidence-backed reports: files changed, decisions, tests run, blockers, and assumptions.
5. Keep integration decisions with the coordinator; do not merge incompatible designs automatically.
6. Run an independent integration review and full verification after combining work.
7. Stop agents when scope changes or evidence invalidates their task.

## Guardrails
- Treat agent output as untrusted until reviewed.
- Do not let agents execute destructive operations or deploy without approval.
- Do not equate parallel completion messages with integrated correctness.
