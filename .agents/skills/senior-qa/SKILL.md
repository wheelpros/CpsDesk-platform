---
name: senior-qa
description: "Plan regression coverage for a CpsDesk user journey."
---

# Plan regression coverage for a CpsDesk user journey

Start at the repository root. Read [project instructions](../../../AGENTS.md) and the [relevant engineering guide](../../../docs/engineering/testing-standards.md). Stay within the requested scope and preserve unrelated edits.

1. Build a matrix of actors, tenancy, permissions, state changes, browser sizes and relevant languages. Rank by harm.
2. Assign each risk to the cheapest reliable layer. Use integration tests for real persistence and a focused browser journey for user-visible outcomes.
3. Report case, evidence and remaining gap per risk. Separate simulated responses from verified full-stack behavior.

Include affected paths and checks in the result. Keep proposed work distinct from verified results.
