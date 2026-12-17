---
name: devops-release
description: "Use for CI/CD, packaging, containers, deployment preparation, release management, and operational readiness."
---

# DevOps & Release Engineering

## Procedure
1. Detect deployment target, runtime, build system, secrets mechanism, and release constraints.
2. Make builds reproducible and pin important toolchain/dependency versions.
3. Separate build-time and runtime configuration.
4. Run lint, type checks, tests, dependency/security checks, and artifact validation in CI.
5. Use least-privilege deployment credentials and protected environments.
6. Add health checks, logs, metrics, alerting, and rollback procedures.
7. Make database migrations compatible with rolling deploys where applicable.
8. Produce versioned artifacts and release notes.
9. Verify the deployed version and critical health signals after release.

## Guardrails
Never deploy, publish, or modify production resources without explicit authorization. Do not print secrets in CI logs.
