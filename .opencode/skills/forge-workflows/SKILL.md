---
name: forge-workflows
description: "Use when chaining the installed skills into an end-to-end recipe: feature delivery, bug fix, C++ contest solve, AI feature, or release readiness. Index of the Forge Coding Skills workflow recipes."
---

# Forge Workflows

Recipes that chain the skills installed under `.opencode/skills/`. They are guidance, not automation. Run commands only after inspecting the target project's real scripts and toolchain.

Supporting files live in `workflows/` beside this file:

- `workflows/feature-delivery.md`
- `workflows/bug-fix.md`
- `workflows/cpp-contest.md`
- `workflows/ai-feature.md`
- `workflows/release-readiness.md`

## Feature delivery

1. `repo-analysis` — inspect instructions, architecture, relevant code.
2. `brainstorming` — resolve ambiguity and compare approaches when non-trivial.
3. `planning` — small independent tasks with file ownership and verification.
4. `implementation` — one vertical slice at a time.
5. `testing` — requirements, boundaries, failure paths.
6. `code-review` — spec compliance, correctness, security, scope.
7. `verification` — fresh checks and exact evidence.

Exit: acceptance criteria met, checks reported truthfully, no user changes overwritten.

## Bug fix

1. `repo-analysis` map the failing path.
2. `debugging` reproduce and prove the root cause.
3. `testing` add a regression test that fails before the patch.
4. `implementation` apply the smallest root-cause fix.
5. `verification` rerun the reproducer and relevant suite.

Exit: regression test passes and the original symptom is gone in the tested environment.

## C++17 contest

1. `competitive-programming` parse constraints, model, prove, analyze complexity.
2. `data-structures-algorithms` compare structures and invariants.
3. `cpp-engineering` implement portable C++17 with safe types.
4. Generate boundary/adversarial tests; differential-test against brute force.
5. `verification` compile with the target standard and run the full test set.

Exit: proof, complexity, implementation, and edge-case tests agree.

## AI feature

1. `brainstorming` + `architecture` decide whether an LLM is needed and define trust boundaries.
2. `ai-ml-engineering` model contract, evaluation, retrieval, fallback, monitoring.
3. `security-review` prompt injection, data access, secrets, privacy.
4. `backend-api` + `database-engineering` server-side authorization and durable state.
5. `testing` quality, latency, cost, failure, access control.
6. `verification` measured behavior and known limitations.

Exit: representative evaluation exists, secrets server-side, access enforced, failure modes handled.

## Release readiness

1. `repo-analysis` confirm release process and target environment.
2. `testing` unit/integration/e2e proportional to risk.
3. `security-review` + `dependency-management`.
4. `performance-engineering` on critical paths.
5. `documentation` user-facing changes, migrations, release notes.
6. `devops-release` build, artifacts, deployment, monitoring, rollback.
7. `verification` final evidence.

Approval gate: deployment or publication requires explicit authorization. A green local build is not proof of production readiness.

Source: Forge Coding Skills v1.0 (MIT). See `LICENSE` and `README.md`.
