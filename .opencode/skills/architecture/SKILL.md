---
name: architecture
description: "Use when designing or evaluating system architecture, module boundaries, deployment topology, or major technology choices."
---

# Architecture Design

## Procedure
1. Establish functional requirements and quality attributes: latency, throughput, availability, privacy, security, maintainability, cost, portability, and offline needs.
2. Map actors, trust boundaries, data flows, and external dependencies.
3. Define module responsibilities and dependency direction. Keep domain logic independent of delivery and storage layers where practical.
4. Compare build-vs-buy and at least two viable designs for consequential decisions.
5. Evaluate failure modes: partial outage, retries, duplicate events, stale cache, data migration, backup/restore, and degraded mode.
6. Choose consistency and transaction boundaries explicitly.
7. Record decisions and rejected alternatives in concise ADRs.
8. Define observability, operational ownership, and migration/rollback.

## Deliverables
Context diagram, component boundaries, key data flows, ADRs, risk register, and staged migration plan.

## Guardrails
Avoid premature microservices, distributed transactions without need, and technology choices unsupported by requirements.
