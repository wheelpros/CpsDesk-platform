---
name: cpsdesk-technical-debt
description: "Prioritize CpsDesk maintenance without broadening feature work."
---

# Prioritize CpsDesk maintenance without broadening feature work

Start at the repository root. Read [project instructions](../../../AGENTS.md) and the [relevant engineering guide](../../../docs/engineering/refactoring-guide.md). Stay within the requested scope and preserve unrelated edits.

1. Gather evidence from change history where available, repeated bugs, complexity, test coverage and duplicated rules.
2. Rank each candidate by impact, frequency and migration risk. Describe a small first extraction and a measurable stopping point.
3. Provide a ranked list with evidence, owner role and regression test. Keep unrelated changes out of the active patch.

Include affected paths and checks in the result. Keep proposed work distinct from verified results.
