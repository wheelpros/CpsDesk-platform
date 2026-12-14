---
name: cpsdesk-refactoring
description: "Split oversized source files safely."
---

# Split oversized source files safely

Start at the repository root. Read [project instructions](../../../AGENTS.md) and the [relevant engineering guide](../../../docs/engineering/refactoring-guide.md). Stay within the requested scope and preserve unrelated edits.

1. Inventory callers, exports, state, transactions and tests. Identify one behavior that can move intact.
2. Characterize the behavior first. Extract one responsibility at a time beside its consumer. Preserve public imports or update all consumers together.
3. Run focused tests before and after. Report line counts, dependency direction and any behavior change separately.

Include affected paths and checks in the result. Keep proposed work distinct from verified results.
