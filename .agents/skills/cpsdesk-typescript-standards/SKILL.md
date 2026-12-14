---
name: cpsdesk-typescript-standards
description: "Design strict TypeScript interfaces and narrowing."
---

# Design strict TypeScript interfaces and narrowing

Start at the repository root. Read [project instructions](../../../AGENTS.md) and the [relevant engineering guide](../../../docs/engineering/naming-conventions.md). Stay within the requested scope and preserve unrelated edits.

1. Read packages/config/tsconfig.base.json and the feature tsconfig. Locate trust boundaries and optional values.
2. Parse unknown data with Zod. Prefer explicit unions for states. Narrow indexed reads and avoid assertions that conceal missing values or broken invariants.
3. Run the affected typecheck and tests for invalid and absent input. Explain any necessary suppression at its source.

Include affected paths and checks in the result. Keep proposed work distinct from verified results.
