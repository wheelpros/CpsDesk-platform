---
name: tech-debt-tracker
description: "Build an evidence-based refactoring backlog."
---

# Build an evidence-based refactoring backlog

Start at the repository root. Read [project instructions](../../../AGENTS.md) and the [relevant engineering guide](../../../docs/engineering/refactoring-guide.md). Stay within the requested scope and preserve unrelated edits.

1. Identify a recurring cost using change history, defect reports, dependency fan-out or test failures. Record signal quality.
2. Group symptoms by cause. Estimate change impact, effort, regression risk and confidence. Separate blockers from unrelated cleanup.
3. Return ranked items with scope, suggested owner role, verification and exit condition. Track improvement using the same measure.

Include affected paths and checks in the result. Keep proposed work distinct from verified results.
