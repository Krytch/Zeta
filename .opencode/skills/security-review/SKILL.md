---
name: security-review
description: "Use for defensive security review of application code, infrastructure, dependencies, authentication, authorization, and data handling."
---

# Defensive Security Review

## Scope
Review systems the user owns or is authorized to assess. Focus on prevention, detection, and remediation.

## Checklist
- Trust boundaries and threat model
- Authentication, session lifecycle, authorization and tenant isolation
- Input validation, output encoding, injection prevention
- CSRF, XSS, SSRF, path traversal, deserialization risks
- Secret storage, rotation, and accidental exposure
- Encryption in transit and at rest where appropriate
- Dependency provenance, known vulnerabilities, and update policy
- Rate limiting, abuse controls, audit logs, and safe error messages
- Secure defaults, least privilege, backup and recovery
- Privacy, retention, deletion, and data minimization

## Procedure
1. Identify assets, actors, entry points, and trust boundaries.
2. Trace sensitive data and privileged operations.
3. Prioritize findings by exploitability and impact.
4. Give exact affected components and defensive fixes.
5. Add regression tests or automated checks.
6. Re-test after remediation.

## Guardrails
Do not access systems without authorization. Do not expose secrets in reports. Prefer safe validation and remediation over weaponized demonstrations.
