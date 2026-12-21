# Directory gateway operations

Use a dedicated PostgreSQL database and a private Redis instance. Keep both separate from the portal, restrict network access and require TLS outside a trusted private network. Create a login role named `connect_app` without ownership, superuser, role management or RLS bypass. Apply the numbered scripts in [apps/connect/sql](../../apps/connect/sql) once in order as the database owner. The web process uses only the restricted login.

## Company enrollment

Verify the portal operator and domain ownership independently. Check its HTTPS issuer and migration level before enrollment. Set `CONNECT_OWNER_URL` in an operator shell only. Run these examples separately from the root as needed.

```sh
pnpm --filter @cpsdesk/connect company add studio portal.studio.example "Studio"
pnpm --filter @cpsdesk/connect company disable studio
pnpm --filter @cpsdesk/connect company enable studio
pnpm --filter @cpsdesk/connect company remove studio
```

The first argument after add is the management slug. Users enter the exact hostname. No paths, aliases, arbitrary URLs or self-registration are accepted. Disabling changes the enrollment revision, invalidating existing authorizations even after re-enabling. Remove only a disabled company after disconnecting it at the portal. Re-enrollment gets a fresh ID.
