---
name: senior-architect
description: "Record an architecture choice for a cross-module CpsDesk change."
---

# Record an architecture choice for a cross-module CpsDesk change

Start at the repository root. Read [project instructions](../../../AGENTS.md) and the [relevant engineering guide](../../../docs/engineering/architecture.md). Stay within the requested scope and preserve unrelated edits.

1. Trace callers and trust boundaries. State constraints, expected scale, compatibility needs and unknowns.
2. Compare extending the existing module with the smallest credible alternative. Evaluate consistency, failure handling, coupling, operational load and rollback.
3. Produce a short decision record with evidence, rejected options, consequences, verification and an explicit revisit trigger.

Include affected paths and checks in the result. Keep proposed work distinct from verified results.
