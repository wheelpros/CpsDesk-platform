---
name: senior-devops
description: "Review build reproducibility, CI and deployment readiness."
---

# Review build reproducibility, CI and deployment readiness

Start at the repository root. Read [project instructions](../../../AGENTS.md) and the [relevant engineering guide](../../../docs/engineering/architecture.md). Stay within the requested scope and preserve unrelated edits.

1. Trace the lockfile, node version, workspace build order, pinned CI actions and Docker stages. Identify environment-specific assumptions.
2. Check how API and web releases interact with schema and flags. Specify health checks, isolation from production and recovery points.
3. Run only authorized local checks. Document image and migration evidence required before a separately approved release.

Include affected paths and checks in the result. Keep proposed work distinct from verified results.
