---
name: tdd-guide
description: "Drive a change through Vitest red green refactor."
---

# Drive a change through Vitest red green refactor

Start at the repository root. Read [project instructions](../../../AGENTS.md) and the [relevant engineering guide](../../../docs/engineering/testing-standards.md). Stay within the requested scope and preserve unrelated edits.

1. Choose one public behavior and the smallest realistic fixture. For a regression, reproduce it before changing the source.
2. Run the failing case for the intended reason, implement a minimal fix and rerun. For pure extraction, begin with passing characterization tests instead.
3. Refactor on green. Run the affected suite and a negative case. Record what failed before, what passed after and which dependencies were real.

Include affected paths and checks in the result. Keep proposed work distinct from verified results.
