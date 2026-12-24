# Directory gateway operations

Use a dedicated PostgreSQL database and a private Redis instance. Keep both separate from the portal, restrict network access and require TLS outside a trusted private network. Create a login role named `connect_app` without ownership, superuser, role management or RLS bypass. Apply the numbered scripts in [apps/connect/sql](../../apps/connect/sql) once in order as the database owner. When upgrading, apply new scripts before starting the new image. The web process uses only the restricted login.

## Company enrollment

Verify the portal operator and domain ownership independently. Check its HTTPS issuer and migration level before enrollment. Set `CONNECT_OWNER_URL` in an operator shell only. Run these examples separately from the root as needed.

```sh
pnpm --filter @cpsdesk/connect company add studio portal.studio.example "Studio"
pnpm --filter @cpsdesk/connect company disable studio
pnpm --filter @cpsdesk/connect company enable studio
pnpm --filter @cpsdesk/connect company remove studio
```

The first argument after add is the management slug. Enroll the bare hostname. Users may type or paste it with `https://`, a port, a path or a trailing dot. The gateway keeps only the hostname, which must match an enrolled company exactly. Aliases and self-registration are not accepted. Disabling changes the enrollment revision, invalidating existing authorizations even after re-enabling. Remove only a disabled company after disconnecting it at the portal. Re-enrollment gets a fresh ID.

## Runtime and checks

Build with `pnpm turbo run build --filter=@cpsdesk/connect...` and run `pnpm --filter @cpsdesk/connect start`. Supply `CONNECT_DATABASE_URL`, `CONNECT_REDIS_URL` and [the encryption key](mcp-gateway-security.md). Bind port 3200 behind HTTPS. Preserve the public Host header. Set `CONNECT_TRUSTED_PROXY` to the exact proxy address or private CIDR, and make sure the proxy replaces inbound forwarding headers. It is required when `NODE_ENV=production`, as in the container image, and the gateway refuses to start without it. Otherwise every visitor would share the proxy's rate limit. It stays optional in development and tests. Keep proxy request and response bodies, cookies, authorization headers and query strings out of access logs. Turn off response buffering for event streams.

Alert on failed `/health` checks, repeated 5xx responses and rising sign-in latency. Readiness requires a restricted PostgreSQL connection with forced tenant isolation and Redis. Rate counters use 60-second windows. Each source address gets 90 OAuth, 180 discovery/help and 300 MCP requests per window, shared by all routes in that group. IPv6 sources are counted per /64 network. Health checks and the stylesheet are not limited. Each enrollment gets 600 MCP requests and each connection 120. A limited request returns 429 and Retry-After. The portal can enforce stricter limits. A failed request is never automatically replayed.

The gateway forwards only the JSON payload, protocol headers and the company credential to the enrolled HTTPS endpoint. It streams responses. Operational events contain the enrollment ID, directory app, known tool name or unknown, status and elapsed milliseconds. Company-side logs remain the activity record.

## Package and deploy

Build from the repository root with `docker build -f apps/connect/Dockerfile -t cpsdesk-connect:local .`. CI includes the connect image in the Docker build and vulnerability scan matrix. The offline candidate check expects that job. Record the gateway's image digest and configuration versions separately from the portal release. Check both the previous gateway image and database backup before rollout.

Deploy only after approval for the server, DNS and issuer. Install the schema outside the app container. Keep the operator credentials out of the runtime. Bring up the gateway, check readiness and discovery at the intended host, then enable one demo company. If verification fails, disable that enrollment, withdraw the portal switch and restore the previous compatible image. With the switch off, the portal accepts direct connections again, but those that ended while it was on need a new approval.
