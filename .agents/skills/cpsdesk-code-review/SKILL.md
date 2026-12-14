---
name: cpsdesk-code-review
description: "Review a diff against CpsDesk merge requirements."
---

# Review a diff against CpsDesk merge requirements

Start at the repository root. Read [project instructions](../../../AGENTS.md) and the [relevant engineering guide](../../../docs/engineering/code-review-checklist.md). Stay within the requested scope and preserve unrelated edits.

1. Inspect the actual patch and the tests for the changed behavior, including untracked additions. Identify user-visible, permission and data changes.
2. Trace the highest-risk path across tenant resolution, contract, service, persistence and UI. Check rollback and failure outcomes.
3. Report findings by impact with file, line, evidence, consequence and smallest correction. Distinguish blockers from optional cleanup.

Include affected paths and checks in the result. Keep proposed work distinct from verified results.
