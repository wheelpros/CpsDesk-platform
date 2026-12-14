---
name: senior-security
description: "Threat model a feature and design defensive acceptance tests."
---

# Threat model a feature and design defensive acceptance tests

Start at the repository root. Read [project instructions](../../../AGENTS.md) and the [relevant engineering guide](../../../docs/engineering/security-standards.md). Stay within the requested scope and preserve unrelated edits.

1. List actors, credentials, assets, stores and boundaries. Include web, API, jobs and any third party involved.
2. Use STRIDE to identify plausible failures per boundary. Rank by likely impact and exposure. Name a responsible owner role and concrete control for each material risk.
3. For each control specify a local negative test, safe evidence and residual risk. Flag unresolved release risks and avoid real customer data.

Include affected paths and checks in the result. Keep proposed work distinct from verified results.
