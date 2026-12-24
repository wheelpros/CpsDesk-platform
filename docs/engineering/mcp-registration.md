# MCP automatic OAuth registration

This document describes the identity-only pilot. See [core reads](mcp-core-reads.md) for the optional staff tools, approvals and rollback.
See [staff reads](mcp-staff-reads.md) for the optional Step 3 tools, prompts, and record attachments.
See [image links](mcp-image-links.md) for optional draft images, branding and profile photos.
See [confirmed changes](mcp-confirmed-changes.md) for the Step 4 write approvals, summary and retry rules.
See [shared changes](mcp-shared-changes.md) for Step 5 approvals, delivery and paginated discovery.
See [administrative changes](mcp-admin-changes.md) for Step 8 staff invitations, role and personal permissions, and phase deletion.
See [team forms](mcp-team-forms.md) for sending, answering and closing forms between colleagues.
See [deleting forms](mcp-form-deletion.md) for deleting client and team forms.
See the [release guide](mcp-release.md) for every switch, the order to turn them on and how to withdraw them.

**Current authorization** Local [Phase 7A readiness work](mcp-phase-7.md) follows the merged [Phase 6 evidence](mcp-phase-6.md) and [Phase 5 review](mcp-phase-5.md). See [decision 0003](decisions/0003-mcp-client-trust-and-registration.md) and the [five-client evidence](mcp-client-compatibility.md). Later work, real host tests, deployments, pushes, merges and infrastructure changes require owner approval. Finish the MCP workstream before independent platform refactors.

## Outcome and evidence

A staff member adds their agency MCP URL to ChatGPT or hosted Claude. The client discovers the issuer and uses an approved client identity. The user still signs in and consents. Only the `whoami` scope and tool are released. Wider access follows [decision 0006](decisions/0006-mcp-access-by-area.md). Static IDs continue to work unchanged.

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

## Phase 4A–4C — local compatibility and consent

- **4A** Capture sanitized public document shapes and assert the stable, security-relevant digests for both grant sets, exact client identities and discovery with CIMD on and off. [Hosted acceptance](mcp-client-compatibility.md) is pending.
- **4B** Resolve the application, display name, callback and exact document from a reviewed catalog. Validate its paths and legacy bindings on startup. Only the two explicit preconfigured IDs use null registration references. Retain the existing SQL callback constraints, stable application IDs, Director policy and tool budgets.
- **4C** Bind the one-time consent choice to the precise authorization and current security state. Recheck the registration and policy during approval. Restrict the browser form to its own origin and the verified callback origin. If a replica finishes registration after an initial SQL miss, check the active SQL digest again before accepting a fresh cache hit.

### Failure handling and recovery

| `cimd_resolution_failed` reason | Action |
|---|---|
| `transport` | DNS, TLS, HTTP, response size, decoding or JSON parsing failed. Block the attempted authorization or refresh. Check connectivity and upstream response limits. Retry through normal revalidation. |
| `invalid_document` | Parsed metadata failed trust checks. Reject the identity. If an active registration existed, check for the suspension audit event and closed grants. |
| `digest_changed` | Approved security metadata changed. Verify suspension and grant closure, then review the vendor change and any required trust decision. |
| `unavailable` | Check registration status, timeouts, SQL, audit, Redis, retrieval budget and lease health. Fail closed. Check the durable ledger before concluding a suspension committed. |

Logs contain a bounded reason, trusted application ID and duration. Keep payloads, identifiers from users, URLs and credentials out of diagnostics. An existing bearer still requires live eligibility on every call. A transport outage alone preserves this eligibility. Suspended registrations can only progress to revoked. Neither state permits automatic reactivation, replacement or ID reuse.

For a future rollback, follow the Phase 3 switch and containment procedure above. Restart in-flight consent after a version change. Leave grants, audit and replay markers intact. An approved static fallback requires a fresh authorization and consent. Stop the pilot on all replicas if containment is uncertain.

## Phase 4D — client onboarding

Use the [client evidence and acceptance matrix](mcp-client-compatibility.md). A profile is an application trust decision. Adding a name to the Director screen cannot make a vendor eligible.

1. Record product, edition, version, evidence date, publisher, official client guide and the intended flow. Distinguish a consumer client from its CLI, API and hosted agent. Require a custom remote HTTPS MCP URL and proof of the OAuth identity the client actually uses. An account test needs separate approval.
2. Review the exact document and callback together. Require public authentication, code, S256, exact resource and issuer, stable HTTPS callback and only `whoami`. The server grants refresh only when offered. Verify document identity, transport and the supported intersection using sanitized fixtures. Never follow branding or key links. Stop on dynamic callbacks, loopback, secrets, signed assertions or an unverified owner.
3. Check the existing constraints in [the client schema](../../packages/db/src/schema/connected-apps/clients.ts) and [0058](../../packages/db/drizzle/0058_oauth_clients.sql). Both the client identity and approved redirect are pinned per application. The grant constraint reserves null references for the original static pair. Verify forced RLS and terminal transitions in 0059. A third application or a changed URL pair needs separately approved schema work before activation. This phase changes none of those constraints.
4. After review, maintain the exact pair and stable label in [hosted profiles](../../apps/api/src/modules/oauth/profiles/hosted.ts). Only explicitly activated entries reach the catalog. Keep the legacy static bindings fixed. Do not place vendor checks in controllers, policy logic or tool handlers. Review outbound HTTPS rules separately. Preserve the off-by-default flag and agency selection.
5. Before considering release, test hostile document variants, both grant sets, real SQL constraints, tenant-specific state, agency policy, separate registration UUIDs, replay, rotation, disconnect and rollback. Require the Director to select the application and staff to approve a new connection. Record results without credential material.

## Phase 4E — lifecycle and recovery

Directors can read `GET /api/settings/connected-apps/registration-status` on an eligible pilot host. The browser uses the existing Director guard. The response is non-cacheable and contains the local CIMD switch plus one application ID and status per reviewed profile. It never contacts a vendor or writes a client. The policy switch controls staff eligibility independently. Reload the page after an incident. Retry a failed status check without saving or losing edits.

| Stored state | Meaning and safe action |
|---|---|
| `unregistered` | No matching tenant row. Only a fresh approved flow can create one. |
| `active` | The stored snapshot matches the reviewed projection. It does not attest to current vendor availability, consent or staff eligibility. When CIMD is off, its tokens cannot be used. |
| `invalid` | A stored identity or digest is inconsistent. Block use, investigate with security and preserve the record. A read never repairs it. |
| `suspended` | A trust failure closed the grants. Check the suspension audit record and investigate the change. A policy toggle, restored document or cache hit cannot resume this ID. |
| `revoked` | Final retirement. Verify the audited closure and retain history. There is no reactivation action. |

**Containment.** A Director can remove an application and save to block new approvals and close existing grants for both methods. Disconnecting a person or everyone closes the targeted grants while leaving future authorization subject to policy. If registration status cannot load, these controls remain available. Disable the pilot across replicas if necessary under a separate operational approval.

**Recovery.** On a transport failure retry normally after the dependency recovers. A display-only change with an identical approved digest preserves the registration. For a changed callback, identity or refresh grant, check suspension and affected grants atomically with audit. If the transaction failed, do not assume containment. Use Director policy to contain the incident. For approved recovery use the existing static ID with a fresh staff consent if the host supports it. Never silently redirect a failed document flow into the static flow.

**Retirement and replacement.** After a separate retirement decision the existing internal deactivation operation can move a suspended row to revoked once. It closes only that registration’s grants and writes its audit event transactionally. No new administrative write or public registration route is available. Retire the existing row before any future removal of its mapping. A replacement needs an independently reviewed, distinct client ID, updated allowlists, a fresh tenant UUID and new consent. Never delete or recycle the original row. Today a new CIMD URL for the same app also requires schema review.

**Profile versions.** Version 1 remains the only accepted version. Reject unknown versions at startup. A future reviewed version must define whether existing grants remain safe. Changing a version invalidates in-flight tickets and stale approvals under lock. Existing grants do not automatically expire on a version change. For a trust reduction, revoke affected grants and block older readers before cutover. Preserve Redis replay markers.

## Phase 4F — registration decision

DCR stays deferred under [decision 0003](decisions/0003-mcp-client-trust-and-registration.md). Both provider registration features are explicitly disabled regardless of CIMD. No registration discovery field, management token, write endpoint or new flag is introduced. Reopen only with an approved product and version, demonstrated need, verified redirect and identity protection, explicit Director eligibility, abuse limits, audit and a separate approval. A CLI requirement alone cannot qualify a consumer product.

## Phase 4G — local acceptance

Use the [local checks and remaining vendor gates](mcp-client-compatibility.md). The [Phase 6 report](mcp-phase-6.md) records local outcomes and open decisions. Live acceptance, rollout and infrastructure changes remain separate decisions.

### Local verification

Run the baseline commands above and the following tests with disposable PostgreSQL and Redis. Only test containers may apply the existing schema. Chromium maps HTTPS callbacks to a local listener. Document fetches use fixtures.

```sh
pnpm --filter @cpsdesk/api exec vitest run test/unit test/api/isolation/mcp test/api/auth/auth.test.ts --maxWorkers=2
pnpm --filter @cpsdesk/db exec vitest run test/rls.test.ts test/oauth-clients.test.ts test/oauth-grants.test.ts test/oauth-upgrade.test.ts test/connected-app-policies.test.ts test/mcp-activity.test.ts --maxWorkers=2
pnpm --filter @cpsdesk/api test:consent
pnpm --filter @cpsdesk/web exec vitest run src/locales/locales.test.ts src/features/settings/hub/settings-sections.test.ts
# Only with DATABASE_URL and DATABASE_OWNER_URL bound to a disposable seeded test stack
pnpm --filter @cpsdesk/web exec playwright test e2e/connected-apps --workers=1
```

## Later work awaiting approval

### Phase 5 — operations

Review shared-egress limits, latency, audit and dependency failure drills. Assign backend and security reviewers to identity and SSRF controls, database reviewers to isolation and operations to overload and recovery.

### Phase 6 — acceptance

Run Vitest, disposable DB RLS and replica tests, browser consent with contained local callbacks, six languages and accessibility. Independently verify each hosted client can connect by URL without credentials, approve and deny, list only whoami, execute it, rotate refresh, disconnect and reconnect. Check static-only, static with CIMD enabled and master disabled. Measure shared-egress abuse limits and latency against Claude's ten-second initial endpoint deadline. Record unknowns as pending.

### Phase 7 — rollout and rollback

Follow the [Phase 7 gates and containment sequence](mcp-phase-7.md). An approved pilot starts with one agency and an accepted static client. Neither disabling CIMD nor shutting down the pilot revokes existing grants. Preserve a restricted management path for authorized revocation before disabling the module. Verify denial across the fleet and portal continuity. Keep all later stages on hold pending separate approvals.

## Directory client migration

Migration `0077_gateway_profiles` extends the identity and metadata checks from 0058. Each directory application must use CIMD at `https://mcp.cpsdesk.com/oauth/{app}.json` and return to `https://mcp.cpsdesk.com/oauth/callback/{app}`, where the same app is either `claude` or `chatgpt`. The original two direct applications keep their static and existing registered grants. Neither directory identity can use a static grant or DCR. The migration alone grants no access.

### Director policy and OAuth identities

The Director policy groups `cpsdesk-chatgpt` with `gateway-chatgpt` and `cpsdesk-claude` with `gateway-claude`. Each platform uses its direct application ID for settings, totals, connection filters and bulk disconnection. Each connection, consent, registration status and activity record keeps its original identity. Disconnecting an individual grant leaves other grants alone. Disabling a platform revokes grants for both identities. Re-enabling it requires fresh consent.

With the gateway enabled, `GET /api/settings/connected-apps` returns a `directory` ID and mode for each platform. For `PUT`, send `methods: "both"` to apply the selected areas to both identities. An older direct-only, directory-only or unequal pair remains unchanged with `methods: "preserve"` and an empty `access` list. To change the areas of a direct-only or directory-only approval, send `methods: "single"` with the new `access` list. It never approves the other method, and is refused with a 409 unless exactly one method is approved. For unequal areas the form proposes their intersection. The server retains the original lists under the policy lock until an explicit change. Omitting a platform removes its approval. The existing policy versions and OAuth tables require no backfill.

With the gateway disabled, omit `methods`. A direct save cannot create a directory approval. Removing a previously paired platform or area still withdraws it from the dormant approval. When the form and replica disagree about method availability, reload before saving. Deploy the API and web client together and refresh open settings pages.

Run `pnpm --filter @cpsdesk/api exec vitest run test/unit/mcp/platforms.test.ts test/api/isolation/mcp-gateway.test.ts` to check split approvals, scoped grants, per-platform filtering, revocation and refresh denial.

Before upgrading, check for existing dynamic identifiers equal to `gateway-claude` or `gateway-chatgpt` and resolve any collision before migrating. There is no data backfill. Disable gateway access before reverting application code. Leave the additive profile support in place to retain registration and audit history.
