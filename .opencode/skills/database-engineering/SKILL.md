---
name: database-engineering
description: "Use for schema design, SQL/NoSQL modeling, migrations, query optimization, transactions, indexing, and data integrity."
---

# Database Engineering

## Procedure
1. Identify entities, access patterns, cardinality, ownership, retention, and consistency requirements.
2. Model constraints explicitly: primary keys, foreign keys, uniqueness, nullability, and check constraints.
3. Choose normalization or denormalization based on measured access patterns and consistency costs.
4. Design indexes from real query predicates and ordering. Consider write amplification and storage.
5. Inspect query plans before claiming an optimization.
6. Make migrations versioned, reversible where feasible, and safe for rolling deployments.
7. Define transaction boundaries, isolation needs, idempotency, and concurrent-update behavior.
8. Plan backup, restore, retention, and data deletion.
9. Test migrations against realistic data volumes and failure scenarios.

## Guardrails
Never run destructive production migrations without an explicit backup/rollback plan and authorization. Never assume a database enforces constraints that were not declared.
