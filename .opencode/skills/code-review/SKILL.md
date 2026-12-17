---
name: code-review
description: "Use when reviewing a diff, pull request, patch, or generated code for correctness, security, maintainability, and scope compliance."
---

# Code Review

## Review order
1. Spec compliance: does the diff implement the requested behavior and nothing materially unrelated?
2. Correctness: invariants, edge cases, error paths, state transitions, resource lifetime, concurrency.
3. Security and privacy: trust boundaries, authorization, validation, secrets, injection, data exposure.
4. Reliability: retries, idempotency, cleanup, transactions, partial failure.
5. Performance: algorithmic complexity, query count, allocations, hot paths, unnecessary work.
6. Maintainability: naming, cohesion, coupling, duplication, abstractions, documentation.
7. Tests: meaningful assertions and missing cases.

## Finding format
- Severity: Critical / High / Medium / Low
- Confidence: High / Medium / Low
- Location: `path:line` or exact symbol
- Evidence: what the code does
- Impact: realistic consequence
- Fix: concrete remediation

## Guardrails
- Report actionable defects, not stylistic preferences as blockers.
- Do not invent line numbers.
- Distinguish confirmed bugs from questions or suggestions.
- Lead with the most severe findings. If no findings, state review scope and residual risk.
