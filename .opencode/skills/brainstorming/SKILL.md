---
name: brainstorming
description: "Use before implementing a vague, ambiguous, or multi-approach feature. Clarifies goals, constraints, acceptance criteria, and design trade-offs before code changes."
---

# Brainstorming

## Trigger
Use when requirements are incomplete, multiple architectures could work, or a feature affects several modules. Do not use for a trivial, fully specified one-line change.

## Procedure
1. Read the relevant project instructions and inspect the existing implementation before proposing a design.
2. Restate the desired outcome in observable terms. Separate confirmed facts, assumptions, and unknowns.
3. Ask one focused question at a time only when an answer changes the design materially. Otherwise state a conservative assumption.
4. Identify constraints: platform, language/runtime versions, compatibility, performance, security, budget, accessibility, offline behavior, and deadline.
5. Produce 2–3 genuinely distinct approaches. For each, explain architecture, benefits, costs, risks, migration impact, and operational burden.
6. Recommend one approach with explicit reasoning. Do not disguise preference as fact.
7. Define acceptance criteria, failure states, non-goals, and a rollback strategy.
8. Save the design note in `docs/decisions/` or the repository's established location when the task warrants a persistent artifact.

## Output
- Goal and non-goals
- Known constraints and assumptions
- Options with trade-offs
- Recommended design
- Acceptance criteria
- Risks and unresolved questions

## Guardrails
- Do not start implementation before the design is sufficiently clear for the task's risk.
- Do not invent requirements or claim stakeholder approval.
- Prefer the simplest design that satisfies stated requirements.
