---
name: cpsdesk-clean-code
description: "Simplify tangled TypeScript flow and remove duplication."
---

# Simplify tangled TypeScript flow and remove duplication

Start at the repository root. Read [project instructions](../../../AGENTS.md) and the [relevant engineering guide](../../../docs/engineering/clean-code.md). Stay within the requested scope and preserve unrelated edits.

1. Read one caller and its tests. Name the function after its observable effect and list its failure cases.
2. Use guard clauses for rejection, return precise values and keep mutations visible. Consolidate repeated policy only if both copies should always change together.
3. Compare normal, missing and denied outcomes. Check logging, audit order and side effects before removing a branch.

Include affected paths and checks in the result. Keep proposed work distinct from verified results.
