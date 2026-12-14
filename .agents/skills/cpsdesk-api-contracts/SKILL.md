---
name: cpsdesk-api-contracts
description: "Evolve Zod request and reply shapes across the monorepo."
---

# Evolve Zod request and reply shapes across the monorepo

Start at the repository root. Read [project instructions](../../../AGENTS.md) and the [relevant engineering guide](../../../docs/engineering/backend-standards.md). Stay within the requested scope and preserve unrelated edits.

1. Find the schema under packages/contracts/src and list web, server and test consumers. Check compatibility with older callers.
2. Define the smallest public response. Validate typed inputs through the established pipe, project database results and exclude private fields.
3. Test invalid, missing and legacy inputs plus response shape for each role. Build the contracts workspace before checking its consumers.

Include affected paths and checks in the result. Keep proposed work distinct from verified results.
