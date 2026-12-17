---
name: dependency-management
description: "Use when adding, upgrading, removing, or auditing packages, SDKs, compilers, and external dependencies."
---

# Dependency Management

## Procedure
1. Identify the need and check whether the standard library or an existing dependency already solves it.
2. Verify package identity, maintainer, release history, license, supported runtimes, and transitive dependencies.
3. Check compatibility with the project's pinned versions and platforms.
4. Prefer minimal, maintained dependencies with clear provenance.
5. Pin or constrain versions according to project policy and update lockfiles.
6. Run tests, build, and security/license checks after changes.
7. Document why a significant dependency is needed and how it is updated.

## Guardrails
Do not install packages from unverified commands or repositories. Do not remove dependencies without checking transitive and runtime usage.
