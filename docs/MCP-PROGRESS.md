# MCP and Connected Apps

13 December 2026 · Release 1 · `feat/mcp-connected-apps` based on Settings at `103ce46`.

## Status

- [x] Verify HTTPS, OAuth, two API instances and the single staff tool locally.
- [x] Move pilot routes into the production API behind `MCP_PILOT`.
- [ ] Deploy the feature branch to demo-api and verify public discovery through Coolify.
- [ ] Owner to test ChatGPT and Claude independently. Record the results here before expanding.
- [ ] Release 2. Staff controls, persistent grants, audit, consent ceilings, quotas, eight reads and rollback drill.
- [ ] Release 3. Choose expanded reads from pilot evidence.
- [ ] Release 4. Require atomic execution and trusted approvals for writes.
- [ ] Release 5. Gate client accounts independently. Anonymous inquiries and WebMCP remain deferred.

## Compatibility matrix

| Client                    | Date       | Protocol and registration                        | Discovery and consent                                           | Tools and whoami                       | Refresh and disconnect                    |
| ------------------------- | ---------- | ------------------------------------------------ | --------------------------------------------------------------- | -------------------------------------- | ----------------------------------------- |
| Local HTTPS probe         | 2026-12-13 | MCP 2026-07-28, public client, S256              | Both metadata types, allow and deny passed                      | Passed                                 | Rotation, replay, token revocation passed |
| Official SDK client 2.5.0 | 2026-12-13 | Stateless Streamable HTTP                        | Supplied bearer from probe                                      | Passed                                 | Separate provider checks                  |
| Local Chromium            | 2026-12-13 | Both registered callback shapes, local listeners | Staff consent in six languages and denial in English and Arabic | Approved code exchange and call passed | Separate provider checks                  |
| ChatGPT                   | Pending    | Static client proposed                           | Awaiting owner                                                  | Awaiting owner                         | Awaiting owner                            |
| Claude                    | Pending    | Static client proposed                           | Awaiting owner                                                  | Awaiting owner                         | Awaiting owner                            |

Local Chromium uses a resolver rule mapping all HTTPS hosts to a loopback listener and asserts the local callback response. An earlier run used route interception alone, which did not reliably contain redirects. Synthetic short-lived codes may have reached the callback hosts. The PKCE verifiers remained local.

## Deployment and client checks

Use the existing **demo-api** Coolify resource and its normal API Dockerfile. Point it at `feat/mcp-connected-apps` for a test deploy. Leave main, the web deployment and the legacy portal alone. The owner prepared the runtime settings and routing. No database migration, frontend deployment or imported credentials are needed.

1. Keep `MCP_PILOT=true` on demo-api only. Use the same runtime-only `MCP_COOKIE_SECRET` on every replica (at least 32 characters). The existing `REDIS_URL` and `BASE_DOMAIN=cpsdesk.co.uk` must be set. Keep TLS termination, Host preservation and routing of /api and /.well-known to demo-api. Never print the secret.
2. Verify the [authorization server](https://demo.cpsdesk.co.uk/.well-known/oauth-authorization-server) reports the exact demo issuer and the [protected resource](https://demo.cpsdesk.co.uk/.well-known/oauth-protected-resource/api/mcp) reports the URL below. An unauthenticated JSON POST should return 401 with a Bearer metadata challenge.
3. Sign in as demo staff in the same browser used for authorization. Create a custom connector using **https://demo.cpsdesk.co.uk/api/mcp** with OAuth, public client authentication (none), PKCE S256, scope `whoami` and the MCP URL as resource. Use a separate static client ID for each app. Leave the OAuth client secret empty. The cookie secret belongs only on the API.
4. For [ChatGPT](https://developers.openai.com/plugins/build/auth) use `cpsdesk-chatgpt` with callback `https://chatgpt.com/connector_platform_oauth_redirect`. For [Claude](https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp) choose the custom OAuth client option with `cpsdesk-claude` and callback `https://claude.ai/api/mcp/auth_callback`. If a client requires a different redirect, a secret or automatic registration, report the requirement. Do not substitute a wildcard.
5. Check denial first, then approve after checking the displayed app, account and agency. List tools and call `whoami`. Expect only the agency name, display name and capability. If practical repeat after 15 minutes to exercise refresh. Disconnect and verify a new call cannot retrieve data without authorization. Report each step and any visible error without query strings, cookies, codes or tokens. Record unobserved steps as unverified.

## Architecture and limits

- The [official SDK](https://github.com/modelcontextprotocol/typescript-sdk) server 2.5.0 and [oidc-provider](https://github.com/panva/node-oidc-provider) 9.16.1 are runtime dependencies. The provider handles the OAuth protocol. Static registration is limited to the two planned clients. No dynamic registration or outbound metadata retrieval. The tool uses a fresh handler on each request.
- Only the resolved demo agency is eligible. The pilot serves its own script-free consent page in six languages, using the existing portal session and CSRF checks. The consent ticket is bound to the interaction and session and consumed once. The protocol routes use a separate authentication policy. Browser cookies cannot supply a bearer identity.
- Each provider instance has its own memory by default. Cross-instance exchange initially failed, so the pilot stores expiring state in agency-prefixed Redis, with hashed lookup IDs and atomic consumption. Authorization codes last 90 seconds, access tokens 15 minutes and grant bindings at most 30 days. Only opaque credentials are exposed. The provider uses an ephemeral internal RSA key per instance. ID tokens are outside the pilot.
- The tool checks live staff status under PostgreSQL RLS and verifies the originating portal session has not been revoked. Explicit sign-out invalidates the associated grant. Revoking either OAuth token invalidates the family. Whether each external app sends revocation when disconnected is unverified. There is no production grant ledger or management UI yet. Use synthetic data only.
- To stop access, set `MCP_PILOT=false` and redeploy all demo-api replicas or restore the previous image. Check metadata and MCP return 404 and browser sign-in still works. Disabling routes does not erase Redis state. For incidents, invalidate affected grants before re-enabling. Do not flush shared Redis.

## Verification

Use Docker, OpenSSL, pnpm and Playwright Chromium. Tests use disposable PostgreSQL and Redis containers, two Nest/Fastify instances within one process and locally generated TLS certificates.

```sh
pnpm --filter @cpsdesk/api exec vitest run --maxWorkers=1 test/api/isolation/mcp.test.ts test/api/auth/auth.test.ts test/unit/mcp-config.test.ts test/unit/whoami.test.ts
pnpm --filter @cpsdesk/api test:consent
pnpm --filter @cpsdesk/api typecheck
pnpm --filter @cpsdesk/api build
```

Release 1 local checks passed on 13 December 2026. The targeted API and unit suites passed 36 tests. All eight Chromium journeys passed with axe WCAG 2.1 AA checks after a setup timeout and an isolated retry using the same limits. API typecheck, API build, Knip and the changed-file commit checks passed. The earlier database RLS run passed 14 checks. Full regression, deployment, real-client testing, separate-process recovery and load testing remain outstanding. Earlier root lint and formatting runs also scanned unrelated worktrees and local caches. Keep those files unchanged.
