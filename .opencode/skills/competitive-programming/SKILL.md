---
name: competitive-programming
description: "Use for algorithmic problem solving, contest solutions, complexity analysis, test generation, and C++17 competitive programming."
---

# Competitive Programming

## Solve pipeline
1. Parse the statement precisely: input/output, constraints, subtasks, indexing, and special cases.
2. Translate the statement into a mathematical model. Define variables and invariants.
3. Derive a brute-force solution first when useful; use it as a correctness oracle for small cases.
4. Choose an optimized algorithm from constraints, not from keyword matching.
5. Prove correctness with a clear invariant, induction, exchange argument, or graph/DP argument.
6. Derive time and memory complexity, including preprocessing and per-query costs.
7. Implement in C++17 using safe types and clear boundaries.
8. Test samples, minimum/maximum values, duplicates, sorted/reverse data, all-equal data, and adversarial structures.
9. Differential-test optimized code against brute force for small random inputs when feasible.
10. Explain why common tempting approaches fail.

## Output format
- Observation and model
- Algorithm and why it fits constraints
- Correctness proof
- Complexity
- C++17 implementation
- Trace on a small example
- Edge cases and tests

## Constraints-first heuristics
Estimate `n log n`, `n sqrt(n)`, `n^2`, and memory before coding. Check overflow bounds explicitly.

## Guardrails
Do not present an unproved greedy choice as obvious. Do not hide a quadratic loop inside a helper and call the solution linear.
