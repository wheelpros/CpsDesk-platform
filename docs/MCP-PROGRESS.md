# MCP and Connected Apps

13 December 2026. Local branch `feat/mcp-connected-apps` starts from `feat/settings` at 103ce46 because local main lacks the reviewed Settings revision. No merge or push. Preserve the owner's untracked AGENTS.md and MCP-PLAN.md. Legacy PHP and Wzone-ai remain read-only. Never import their tokens.

## Release checklist

- [x] 1a. Verify local HTTPS whoami and evaluate provider integration. See 731d079 and 389e63e.
- [ ] 1b. Verify a disposable publicly reachable synthetic tenant with ChatGPT and Claude independently. This blocks expansion under [the MCP plan](./MCP-PLAN.md).
- [ ] 2. Staff pilot after client verification. Require live consent ceilings, durable audit, quotas, six-language management, eight reads, parity tests and rollback drill.
- [ ] 3. Select additional reads from pilot evidence.
- [ ] 4. Gate writes on trusted approvals, atomicity and retry tests.
- [ ] 5. Independently gate client access. Public inquiries and WebMCP remain deferred.

## Implementation and decisions

Use [official TypeScript SDK v2](https://github.com/modelcontextprotocol/typescript-sdk) client and server 2.5.0 and [oidc-provider](https://github.com/panva/node-oidc-provider) 9.16.1 with matching types, pinned as API development dependencies. Keep this provider for the next compatibility trial. It handled discovery, interaction callbacks, code exchange, resource indicators, refresh rotation and revocation without a custom authorization server. Production adoption depends on client results and durable storage review. Follow the [authorization specification](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization).

The test suite starts two Nest/Fastify HTTPS listeners on ephemeral loopback ports with independent provider instances in one Node process. Each request creates and closes its own SDK handler. OpenSSL generates local certificates in memory. The test client pins the certificate and preserves the synthetic host. Only Acme has an issuer. Beta and unknown hosts cannot use it. Consent uses the portal session and origin guards, with decisions submitted by test code. No human-facing consent page exists yet.

The built-in memory adapter creates separate stores per provider. Cross-replica code exchange failed with it. A disposable tenant-prefixed Redis adapter now shares expiring records, hashes lookup IDs, consumes codes and refresh tokens atomically and invalidates grant families on replay. PostgreSQL supplies live staff identity under withTenant. Only agency name, display name and whoami capability leave the tool. The legacy me endpoint includes more personal fields.

## Compatibility matrix

| Client                        | Protocol and registration                       | Discovery and consent                          | List and call        | Refresh and disconnect                        |
| ----------------------------- | ----------------------------------------------- | ---------------------------------------------- | -------------------- | --------------------------------------------- |
| Local HTTPS probe, 2026-12-13 | 2026-07-28 envelope, static public client, S256 | Both metadata endpoints, allow and deny passed | whoami passed        | Rotation, replay and bearer revocation passed |
| SDK client 2.5.0, 2026-12-13  | Streamable HTTP stateless fallback              | Supplied bearer from probe                     | List and call passed | Tested separately through provider            |
| ChatGPT                       | Unverified                                      | Not run                                        | Not run              | Not run                                       |
| Claude                        | Unverified                                      | Not run                                        | Not run              | Not run                                       |

## Reproduce and verify

Use Docker, pnpm 12 and OpenSSL on PATH or Git for Windows. Tested using Node 26.13.0. Build workspace dependencies before testing.

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm --filter @cpsdesk/api exec vitest run test/api/isolation/mcp.test.ts test/unit/whoami.test.ts test/api/auth/auth.test.ts
pnpm --filter @cpsdesk/db exec vitest run test/rls.test.ts
```

- 29 API and contract checks and 14 database RLS checks passed. Includes invalid parameters, callback and resource mismatch, simultaneous code exchange, mixed credentials, dropped HTTPS calls, client and cross-agency denial, deactivated staff and existing browser auth.
- Workspace build passed (6 tasks), workspace typecheck passed (10 tasks). API typecheck and changed-file lint rerun after cancellation coverage passed. Commit hooks passed for code.
- Root lint reports six errors in pre-existing nested worktrees. ESLint excluding .worktrees passed. Root format check flagged four local cache and Playwright state files. Leave them untouched. Changed-file Prettier passed.
- Full regression, Playwright, axe, production proxy, multi-process failover and load tests remain outstanding.

## External verification and operations

No public environment or client test workspaces supplied. Do not publish this loopback fixture. Before remote testing provision an isolated HTTPS deployment with synthetic data, dedicated signing and cookie keys, intentional consent UI, registered callbacks and explicit disconnect. Route both well-known paths and /api/mcp through its gateway. Verify the issuer and resource match the canonical host. Test application-specific static registration first. Evaluate CIMD and DCR only if required.

1. In a test workspace follow [ChatGPT custom MCP setup](https://developers.openai.com/api/docs/guides/custom-mcp-server). Use OAuth and the disposable agency's HTTPS /api/mcp URL.
2. Independently add a custom connector in [Claude Connectors](https://support.claude.com/en/articles/11176164-use-connectors-to-extend-claude-s-capabilities) using the same URL and its own OAuth registration.
3. For each client capture date, negotiated protocol, registration, discovery, denied and approved consent, list, call, refresh and disconnect. Verify both old access and refresh credentials fail after disconnect. Never log credentials. Update the matrix before proceeding.

The probe uses provider development keys, an automated interaction and ephemeral Redis. It does not prove durable disconnect, revocation through deactivation followed by reactivation, full tenant persistence, independent process recovery or production audit. Require a forced-RLS grant ledger, transaction design and key management review before production. No migrations, environment changes or live routes ship here. Both audiences stay off. Stop tests to tear down listeners and containers. Roll back by reverting the feature commits in reverse order and reinstalling from the restored lockfile.
