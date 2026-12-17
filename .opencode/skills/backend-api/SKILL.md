---
name: backend-api
description: "Use for backend services, REST/GraphQL APIs, authentication, authorization, validation, and distributed request handling."
---

# Backend & API Engineering

## Procedure
1. Define API consumers, resource model, operations, authorization rules, and compatibility expectations.
2. Validate all untrusted input at the boundary using explicit schemas.
3. Separate transport, application/domain logic, and persistence responsibilities.
4. Enforce authentication and per-resource authorization on the server; never trust UI visibility.
5. Use correct HTTP semantics, status codes, pagination, filtering, and stable error formats.
6. Add idempotency for retryable mutations where duplicate execution is harmful.
7. Set timeouts, bounded retries with backoff, request limits, and cancellation.
8. Use transactions for invariants spanning multiple writes.
9. Add structured logs, correlation IDs, metrics, and health checks without leaking secrets.
10. Test success, validation, authorization, conflict, timeout, and partial-failure paths.

## Guardrails
Do not expose stack traces or internal secrets to clients. Do not treat CORS as authorization.
