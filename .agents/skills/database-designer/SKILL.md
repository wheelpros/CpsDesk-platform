---
name: database-designer
description: "Design a relational model and efficient access paths."
---

# Design a relational model and efficient access paths

Start at the repository root. Read [project instructions](../../../AGENTS.md) and the [relevant engineering guide](../../../docs/engineering/database-standards.md). Stay within the requested scope and preserve unrelated edits.

1. Model ownership, cardinality, lifecycle, retention and common read and write paths. Identify the invariant that must survive concurrent requests.
2. Prefer database constraints for durable invariants. Specify tenant-safe uniqueness, foreign keys and indexes matched to filtering and ordering.
3. Check representative plans, foreign-tenant access and concurrent conflicting writes in a disposable database. Identify unused index costs.

Include affected paths and checks in the result. Keep proposed work distinct from verified results.
