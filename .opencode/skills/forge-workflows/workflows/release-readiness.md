# Release Readiness Workflow

1. `repo-analysis` to confirm release process and target environment.
2. `testing` for unit, integration, and end-to-end coverage appropriate to risk.
3. `security-review` and `dependency-management` for relevant exposure.
4. `performance-engineering` for known critical paths.
5. `documentation` for user-facing changes, migration notes, and release notes.
6. `devops-release` for build, artifact, deployment, monitoring, and rollback checks.
7. `verification` for final evidence.

**Approval gate:** deployment or publication requires explicit authorization. A green local build is not proof of production readiness.
