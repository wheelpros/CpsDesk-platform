# MCP automatic OAuth registration

**Current authorization** Local Phase 3 CIMD only. Later work, real host tests, deployments, pushes, merges and infrastructure changes require owner approval. Finish the MCP workstream before independent platform refactors.

## Outcome and evidence

A staff member adds their agency MCP URL to ChatGPT or hosted Claude. The client discovers the issuer and uses an approved client identity. The user still signs in and consents. Only the existing whoami scope and tool can be granted. Static IDs continue to work unchanged.

Reviewed on 14 December 2026 at b177b04. The [MCP registration specification](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization/client-registration) prioritizes a configured client, recommends CIMD and retains deprecated [RFC 7591 registration](https://www.rfc-editor.org/rfc/rfc7591) for compatibility. See [authorization](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization) and [security](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization/security-considerations).

| Host | Public client metadata checked | Exact callback |
|---|---|---|
| [ChatGPT](https://developers.openai.com/plugins/build/auth) | [chatgpt.com/oauth/client.json](https://chatgpt.com/oauth/client.json) | https://chatgpt.com/connector_platform_oauth_redirect |
| [Claude](https://claude.com/docs/connectors/building/authentication) | [claude.ai/oauth/mcp-oauth-client-metadata](https://claude.ai/oauth/mcp-oauth-client-metadata) | https://claude.ai/api/mcp/auth_callback |

Both documents exposed authorization code and refresh grants plus an unrelated grant. Accept only the permitted intersection. ChatGPT lists none and private_key_jwt while the older singular field prefers private_key_jwt. Restrict oidc-provider to none and verify negotiation. Preserve exact RFC 9207 issuer responses on successes and redirected errors for the stable callback. Claude normally needs CIMD advertised together with none and may use DCR per fresh connection. Native Claude Code loopback and callback-ID-specific URLs need separate approval. Document checks do not establish live interoperability. Keep the external matrix in [MCP progress](../MCP-PROGRESS.md) pending.

## Baseline and Phase 1

See [decision 0001](decisions/0001-oauth-identities.md). Use the engineering standards, SOLID, tenant isolation, security, MCP and testing skills. Review the diff with the code review checklist. Preserve existing modules and avoid new services without an I/O boundary.

1. Establish the baseline with the API dependency build, API typecheck and focused Vitest command below. Record any pre-existing failure separately.
2. Separate the stable application catalog (Director ID and trusted display name) from exact static OAuth registrations (client ID, profile and callbacks). Keep cpsdesk-chatgpt and cpsdesk-claude unchanged. Require unique application IDs, unique client IDs and one registration per profile until an exact durable registration binding exists.
3. Map provider config from registrations using only OAuth properties. Validate consent against an exact callback from the resolved client. Use the protocol ID for provider grants and the application ID for policy, SQL approvals and labels. Keep the staff session, interaction UID, same-origin, revision and one-time ticket checks.
4. In GrantBindings resolve the exact client and compare the stored application, account, provider hash and consent. In MCP authorization require token client and provider grant client equality before returning a principal with the application ID. Keep exact resource, audience, whoami, active session and live staff checks.
5. Use the application catalog for stored policy, Director listing, changes, disconnect and audit. Existing quotas and activity aggregate on applicationId. Unknowns must fail closed. Preserve legacy grants and the existing browser contracts.
6. Test deliberately unequal identifiers in isolated fixtures without adding a live client. Verify both static exchanges, wrong client, wrong callback, foreign tenant, replay, disconnection and policy reduction. Assert discovery has no new mechanism, tool list or scope. No migration, registration API, outbound metadata retrieval or flag changes in Phase 1.

Run from the workspace root with the pinned package manager.

```sh
pnpm --filter @cpsdesk/api... run build
pnpm --filter @cpsdesk/api typecheck
pnpm --filter @cpsdesk/api exec vitest run test/unit/mcp test/api/isolation/mcp --maxWorkers=2
pnpm lint
pnpm format:check
```

The initial build and typecheck passed. On the unmodified application the focused suite passed 67 tests in 12 files with disposable PostgreSQL and Redis. This includes the existing static behavior, not future registration flows. The Phase 1 merge (PR #38, `e740e2b`) passed the same baseline with 72 tests in 14 files before Phase 2 work began.

## Phase 2 — storage

See [decision 0002](decisions/0002-oauth-client-storage.md) for the local implementation and migration precautions.

The Redis adapter requires a positive TTL. Provider DCR Client.upsert has no TTL. Route Client operations to a dedicated tenant repository. Leave expiring artifacts and replay controls in Redis. For CIMD keep validation state separate from provider Client.find so persisted snapshots never bypass revalidation.

Add oauth_clients with agency_id, internal UUID, exact client_id, application_id, method, safe label, bounded approved metadata, digest, status, created, validated, last-used and revoked timestamps. No secrets. Unique tenant and client, tenant and UUID, and a composite reference including profile for grants. Index tenant with application and status, plus cleanup age. Use forced RLS, tenantPolicy, restricted cps_app privileges, immutable identity and revocation history. Add a nullable agency-bound client reference to oauth_grants. Null is allowed only for the original static mappings. Resolve both identities and lock current eligibility on approval. Validate grant account, client and registration on refresh and every bearer use. Preserve immutable consent and audit.

Test two agencies, missing tenant, duplicate races, upgrade from old data, restarts and two replicas. Keep the pilot off through incompatible cutovers. Recheck the migration journal when implementing.

## Phase 3 — CIMD

`MCP_OAUTH_CIMD=true` opts eligible pilot issuers into the two exact hosted documents above. It defaults off. The same switch controls native provider resolution and the RFC 8414 advertisement. Keep `MCP_PILOT` and `MCP_AGENCIES` authoritative. No additional registration endpoint, migration, client secret, scope or tool is required.

- The pinned provider implements draft-03. Its Client adapter checks persisted clients before native CIMD. Keep URL IDs out of that adapter. Use allowFetch before network and allowClient on every resolution. Pass the provider only the approved public code flow. Ignore external branding and never dereference key URLs.
- Resolve all addresses and reject mixed or special-use answers. Pin a public address with TLS verification for the original hostname. Require 200 JSON, at most 32 KiB, no redirects, and a three-second ceiling including DNS. The provider can supply a shorter deadline. Require outbound network rules limiting HTTPS to approved origins and denying internal destinations before any rollout.
- Provider-local cache lifetime is zero. Redis coalesces fetches per agency and document under a five-second lease. The shared budget is 12 retrieval attempts per agency per minute, including failures. Only the digest of an active SQL registration can satisfy a fresh cache entry. Honor cache restrictions, age and expiry with a one-hour cap and 30-second fallback. Re-fetch on expiry. No stale fallback for new flows.
- Consent rechecks the provider. Refresh and authorization require current resolution. Existing bearer calls check live SQL eligibility without outbound network I/O. A temporary transport failure blocks resolution while preserving existing grants. A rejected trust profile or changed approved digest suspends the registration and closes its grants transactionally. Watch `cimd_resolution_failed` and Connected Apps audit events. Confirm independent vendor behavior before claiming compatibility.
- For static-only rollback disable `MCP_OAUTH_CIMD` on all replicas. Check discovery and static exchange. Disabled CIMD tokens cannot be used but disabling alone does not revoke grants. For containment revoke affected registrations and disable the pilot if needed. Preserve audit history and Redis replay markers. Phase 2 forbids reusing suspended or revoked IDs. Use the static client with fresh consent while reviewing recovery separately.

## Later phases awaiting approval

### Phase 4 — DCR

Add default-off MCP_OAUTH_DCR and advertise registration_endpoint only when active. Route POST /api/oauth/register through tenant, origin, quota and strict prevalidation before native provider registration. Accept bounded JSON, explicit none, approved exact web callback, authorization_code with optional refresh_token, code and absent or whoami scope. Ignore unknown RFC metadata. Reject secrets, unsafe recognized fields and unapproved callbacks. Disable management and registration access tokens. Return 201 with random ID and accepted metadata only. Use 400 invalid_client_metadata or invalid_redirect_uri, 404 disabled, 413 size, 415 media type, 429 with Retry-After and 503 for dependencies.

Self-asserted names and callbacks do not prove vendor identity. Use server-controlled classification, visibly distinguish unverified registrations and require explicit Director eligibility before authorization. Never inherit a prior grant. If classification cannot meet policy, leave DCR off.

Start with 16 KiB requests, 10 per source per minute, 60 per agency per minute, 500 daily, five concurrent and 2,000 active per agency. Validate trusted proxies. Count failures. Use shared atomic Redis limits and transactionally enforce durable caps. Fail closed independently of the general limiter. Test simultaneous registrations and shared egress. Review never-used registrations after 24 hours and inactive ones after 90 days. Preserve reusable clients and grant history.

### Phase 5 — authorization and operations

Bind the ticket to exact registration and security digest. Reject changed client, inactive grant or changed policy. Deny refresh and next call after revocation. Keep app budgets shared across registrations. Audit registration, policy changes, suspension and revocation atomically. Bound rejection telemetry. Emit method, outcome, correlation and duration without payloads, raw credentials, user URLs or tokens. Test database, audit and Redis outages, consent races, stale caches and metadata changes. Assign backend and security reviewers to identity and SSRF controls, database reviewers to isolation and operations to overload and recovery.

### Phase 6 — acceptance

Run Vitest, disposable DB RLS and replica tests, browser consent with contained local callbacks, six languages and accessibility. Independently verify each hosted client can connect by URL without credentials, approve and deny, list only whoami, execute it, rotate refresh, disconnect and reconnect. Check static-only, each mechanism independently, both enabled and master disabled. Measure shared-egress abuse limits and latency against Claude's ten-second initial endpoint deadline. Record unknowns as pending.

### Phase 7 — rollout and rollback

Only with separate approval, migrate with routes disabled, verify migrations and replicas, then enable one agency, static first, CIMD next and DCR only when needed. A mechanism switch stops new resolution and advertisement. For containment revoke affected grants and registrations, then set MCP_PILOT=false across replicas. Verify discovery and MCP return 404 and ordinary sign-in still works. Preserve history, avoid older images accepting revoked bindings and never flush shared Redis.
