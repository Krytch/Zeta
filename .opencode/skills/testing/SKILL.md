---
name: testing
description: "Use when adding or changing behavior, designing test coverage, or evaluating whether a feature is safe to merge."
---

# Testing

## Test strategy
Derive tests from user-visible behavior and contracts, not merely from the implementation's current shape.

## Procedure
1. Identify the contract, invariants, and failure modes.
2. Select the lowest test level that gives meaningful confidence:
   - Unit: deterministic domain logic.
   - Integration: module boundaries, database, filesystem, queues, network adapters.
   - End-to-end: critical user journeys across the running system.
   - Contract: compatibility between independently deployed components.
3. Cover normal behavior, boundaries, invalid inputs, empty states, error paths, and relevant concurrency.
4. Prefer real implementations for domain logic. Mock only external or nondeterministic boundaries.
5. For bug fixes, demonstrate red-green: test fails before patch and passes after patch.
6. Keep tests isolated, deterministic, readable, and fast enough to run regularly.
7. Run targeted tests, then the broadest practical suite.
8. Report skipped tests and environmental blockers explicitly.

## Test case matrix
For each requirement consider: valid, minimum, maximum, empty, malformed, duplicate, unauthorized, unavailable dependency, timeout, retry, and persistence/restart behavior where relevant.

## Guardrails
- Do not weaken assertions merely to make tests pass.
- Do not delete a failing test without proving it is obsolete.
- Do not claim coverage guarantees correctness.
