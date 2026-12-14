---
name: cpsdesk-engineering-standards
description: "Plan and verify a CpsDesk change across workspaces."
---

# Plan and verify a CpsDesk change across workspaces

Start at the repository root. Read [project instructions](../../../AGENTS.md) and the [relevant engineering guide](../../../docs/engineering/code-review-checklist.md). Stay within the requested scope and preserve unrelated edits.

1. Map the affected user action to its web feature, shared contract, API module and storage. Read AGENTS.md and docs/engineering/README.md first.
2. Select only the applicable skills from the catalog. Write the expected behavior, the forbidden outcome and the smallest change that demonstrates both.
3. Check the diff against the review checklist. Report passing commands, gaps and any additional scope that needs approval.

Include affected paths and checks in the result. Keep proposed work distinct from verified results.
