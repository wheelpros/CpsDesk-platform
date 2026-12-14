# Database standards

An agency-owned table has a non-null agency_id, agency foreign key, index, unique agency and ID pair, tenantPolicy and forced RLS. Use composite foreign keys for tenant-owned relationships. Review the permissions granted to cps_app independently of the table owner.

## Migration sequence

1. Read the latest journal and inspect the old reader and writer. Define the invariant before choosing storage. Preserve revocation and immutable approval history.
2. Change the Drizzle schema, run `pnpm --filter @cpsdesk/db generate` and inspect generated SQL. Use `pnpm --filter @cpsdesk/db exec drizzle-kit generate --custom --name <name>` for privileges, functions and forced RLS.
3. Test on new and populated disposable PostgreSQL. Re-run generation to check drift. Exercise missing tenant context, both agency directions, conflicting writes and rollback against the older application.
4. Keep expensive backfills bounded. Document lock expectations, index rationale, recovery and any incompatible deployment window. Use local fixtures only until separate remote approval.

The runtime uses withTenant transactions in repository files. Avoid leaking transaction handles across requests. Keep comparisons and joins scoped even when RLS adds another layer.
