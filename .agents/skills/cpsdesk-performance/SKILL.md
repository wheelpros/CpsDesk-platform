---
name: cpsdesk-performance
description: "Measure API latency, database work and React rendering."
---

# Measure API latency, database work and React rendering

Start at the repository root. Read [project instructions](../../../AGENTS.md) and the [relevant engineering guide](../../../docs/engineering/testing-standards.md). Stay within the requested scope and preserve unrelated edits.

1. Choose one representative interaction with fixed data, concurrency and environment. Record baseline latency and resource counts.
2. Locate the dominant cost using query counts, plans on fixtures, a browser trace or queue timings. Change one factor while preserving authorization checks.
3. Compare p50, p95 and sample size under the same workload. Confirm no tenant cache leakage or stale access decision.

Include affected paths and checks in the result. Keep proposed work distinct from verified results.
