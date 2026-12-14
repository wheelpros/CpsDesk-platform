---
name: cpsdesk-architecture-boundaries
description: "Check imports and ownership between API, web and shared packages."
---

# Check imports and ownership between API, web and shared packages

Start at the repository root. Read [project instructions](../../../AGENTS.md) and the [relevant engineering guide](../../../docs/engineering/architecture.md). Stay within the requested scope and preserve unrelated edits.

1. Draw the dependency path from the changed entry point to its external effects. Inspect eslint.config.js for enforced restrictions.
2. Keep browser dependencies independent of the database. Route MCP adapters through domain services. Move a shared business decision to its owning module.
3. Check for reverse imports and cycles. Run pnpm lint and affected workspace typechecks. Confirm no direct Drizzle imports in the API.

Include affected paths and checks in the result. Keep proposed work distinct from verified results.
