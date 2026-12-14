---
name: cpsdesk-solid
description: "Evaluate responsibility, substitutability and dependency boundaries."
---

# Evaluate responsibility, substitutability and dependency boundaries

Start at the repository root. Read [project instructions](../../../AGENTS.md) and the [relevant engineering guide](../../../docs/engineering/solid-principles.md). Stay within the requested scope and preserve unrelated edits.

1. Name the actors that change this unit and trace the dependencies they actually use.
2. Split unrelated policy from orchestration. Inject a narrow dependency at a real I/O or variation boundary. Prefer concrete collaborators until substitution is useful.
3. Run the same success, failure and tenant tests for each supported implementation. Explain which change can now be made independently.

Include affected paths and checks in the result. Keep proposed work distinct from verified results.
