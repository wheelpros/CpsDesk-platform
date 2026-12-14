---
name: migration-architect
description: "Plan a compatible schema rollout with recovery."
---

# Plan a compatible schema rollout with recovery

Start at the repository root. Read [project instructions](../../../AGENTS.md) and the [relevant engineering guide](../../../docs/engineering/database-standards.md). Stay within the requested scope and preserve unrelated edits.

1. List current and previous readers, writers, null behavior, affected row counts and locks. Check the current Drizzle journal.
2. Sequence expansion, compatible reads and writes, bounded backfill, validation and eventual removal. Keep irreversible cleanup separate.
3. Rehearse upgrade, retry and application rollback on disposable data. Show how revocations and tenant constraints survive mixed versions.

Include affected paths and checks in the result. Keep proposed work distinct from verified results.
