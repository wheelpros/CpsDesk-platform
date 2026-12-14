---
name: cpsdesk-database
description: "Change Drizzle tables, queries, indexes and migrations."
---

# Change Drizzle tables, queries, indexes and migrations

Start at the repository root. Read [project instructions](../../../AGENTS.md) and the [relevant engineering guide](../../../docs/engineering/database-standards.md). Stay within the requested scope and preserve unrelated edits.

1. Inspect packages/db/src/schema, the migration journal and the affected tenant repositories. Establish whether existing data needs backfill.
2. Generate schema changes through the db workspace. Put privileges and forced RLS in a custom migration. Scope reads and writes including joins by tenant.
3. Apply to disposable PostgreSQL, verify existing records, RLS and the appropriate indexes. Re-run generation and inspect the diff.

Include affected paths and checks in the result. Keep proposed work distinct from verified results.
