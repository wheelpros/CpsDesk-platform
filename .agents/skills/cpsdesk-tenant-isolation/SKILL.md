---
name: cpsdesk-tenant-isolation
description: "Review agency boundaries for any new data path."
---

# Review agency boundaries for any new data path

Start at the repository root. Read [project instructions](../../../AGENTS.md) and the [relevant engineering guide](../../../docs/engineering/security-standards.md). Stay within the requested scope and preserve unrelated edits.

1. Trace host resolution through TenantGuard and CurrentAgency. Follow agencyId into every repository, job, cache key and storage operation.
2. Use withTenant in repositories, tenant-scoped keys, composite foreign keys and forced RLS. Never derive agency authority from submitted data.
3. Exercise two agencies as cps_app and a missing tenant context. Test malformed, missing and foreign IDs plus writes. Run packages/db/test/rls.test.ts.

Include affected paths and checks in the result. Keep proposed work distinct from verified results.
