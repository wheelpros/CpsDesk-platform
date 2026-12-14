---
name: pw-review
description: "Review Playwright journeys for reliability and useful assertions."
---

# Review Playwright journeys for reliability and useful assertions

Start at the repository root. Read [project instructions](../../../AGENTS.md) and the [relevant engineering guide](../../../docs/engineering/testing-standards.md). Stay within the requested scope and preserve unrelated edits.

1. Read the relevant apps/web/e2e fixture, configuration and shard setup. Identify shared state, authentication and network interception.
2. Prefer role-based selectors, isolated data, observable waits and assertions on user outcomes. Distinguish mocked journeys from end-to-end coverage.
3. Check phone, desktop, Arabic and English where relevant. Reproduce flakiness in isolation and under the normal shard before recommending retries.

Include affected paths and checks in the result. Keep proposed work distinct from verified results.
