# Database standards

An agency-owned table has a non-null agency_id, agency foreign key, index, unique agency and ID pair, tenantPolicy and forced RLS. Use composite foreign keys for tenant-owned relationships. Review the permissions granted to cps_app independently of the table owner.

## Migration sequence

1. Read the latest journal and inspect the old reader and writer. Define the invariant before choosing storage. Preserve revocation and immutable approval history.
2. Change the Drizzle schema, run `pnpm --filter @cpsdesk/db generate` and inspect generated SQL. Use `pnpm --filter @cpsdesk/db exec drizzle-kit generate --custom --name <name>` for privileges, functions and forced RLS.
3. Test on new and populated disposable PostgreSQL. Re-run generation to check drift. Exercise missing tenant context, both agency directions, conflicting writes and rollback against the older application.
4. Keep expensive backfills bounded. Document lock expectations, index rationale, recovery and any incompatible deployment window. Use local fixtures only until separate remote approval.

The runtime uses withTenant transactions in repository files. Avoid leaking transaction handles across requests. Keep comparisons and joins scoped even when RLS adds another layer.

## Checking query changes

Use the API role on disposable PostgreSQL. Seed two agencies, compare results on the same rows and count data statements separately from transaction setup. Check plans with the tenant set. For small fixtures a sequential scan can be cheaper than an index. Use representative volumes before proposing a migration.

- **Meeting hosts**. Check the assigned team in order with one batch per permission. Only an empty team can use the agency-wide fallback. It requires both calendar access and access to all clients. Read current grants on each request.
- **Project pages**. The list and its filtered total use the same search, client and status filters. Tiles count every project visible to the viewer. Check both a search by client name and an empty page beyond the last result.
- **Phase assignments**. Lock and version-check the phase before changing teammates. Group existing assignments by destination status within that transaction. Keep each person's history and the audit event in the same transaction.

For these query-only changes, roll back the affected API commits in reverse order and rerun the meeting, project and isolation suites. The previous readers and writers use the same schema. Verify that an invalid cross-agency reassignment also undoes the earlier valid edit in the transaction.
