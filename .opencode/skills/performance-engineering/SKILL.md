---
name: performance-engineering
description: "Use when investigating slow code, high memory use, latency, throughput, rendering bottlenecks, or database performance."
---

# Performance Engineering

## Procedure
1. Define the metric: latency percentile, throughput, CPU, memory, I/O, bundle size, or query cost.
2. Establish a reproducible baseline under representative conditions.
3. Profile to locate the dominant cost. Do not optimize based on intuition alone.
4. Form a hypothesis and change one bottleneck at a time.
5. Consider algorithmic complexity before micro-optimizations.
6. Check allocation, caching, batching, concurrency, data locality, and I/O boundaries.
7. Measure before/after with the same workload and environment.
8. Check correctness, tail latency, memory pressure, and operational trade-offs.
9. Document the benchmark method and limitations.

## Guardrails
Do not claim speedups from incomparable measurements. Avoid premature caching and unbounded concurrency.
