---
name: cpsdesk-testing
description: "Choose CpsDesk Vitest, Testcontainers and browser coverage."
---

# Choose CpsDesk Vitest, Testcontainers and browser coverage

Start at the repository root. Read [project instructions](../../../AGENTS.md) and the [relevant engineering guide](../../../docs/engineering/testing-standards.md). Stay within the requested scope and preserve unrelated edits.

1. Map each observable change to a unit, API, persistence or user journey test. Reuse seeded agencies and existing fixtures.
2. Use real disposable database and Redis dependencies for integration. Keep synthetic callback traffic local. Include denied and recovery cases.
3. Run the focused checks, then affected integration and browser suites. Record exact counts, failures and unexecuted cases separately.

Include affected paths and checks in the result. Keep proposed work distinct from verified results.
