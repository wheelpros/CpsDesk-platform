# MCP and Connected Apps

## Directory gateway · local development

The `feat/mcp-directory-gateway` branch adds the [shared sign-in service](engineering/mcp-gateway.md), operator enrollment, two separate Director controls and portal migration 0077. The [directory review checklist](engineering/mcp-directory-submission.md) describes the proposed demo scope and the hosted evidence still needed. Deployment, enrollment and production switches remain pending. The following notes record earlier phases.

## Earlier releases

13 December 2026 · Release 1 · `feat/mcp-connected-apps` based on Settings at `103ce46`.

## Phase 7B–7H engineering

The [offline stage comparison](engineering/mcp-rollout.md) checks the evidence sequence from preparation through handover. Use the [unsigned review template](engineering/mcp-decision-template.md) for authorized decisions and independently collected observations. Operational work and production acceptance remain on hold.

## Phase 7A review · 15 December 2026

[PR 43](https://github.com/wheelpros/CpsDesk-platform/pull/43) merged. The [readiness review](engineering/mcp-phase-7.md) records passing checks on the head and merge, a failed paired latency guard and open release decisions. The local follow-up shows the reviewed hostname on consent in six languages, tests revocation across restart and checks supplied observation and cohort evidence. Production and hosted tests remain on hold. The original pilot instructions below are historical and must not be used for a release.

## Local Phase 6 update · 15 December 2026

The [acceptance report](engineering/mcp-phase-6.md) covers the merged Phase 5 baseline, two active agencies and one excluded agency, both protocol generations, session and token lifetimes, real portal sign-in and disconnect, and the standard Chromium consent rerun. Static and hosted metadata fixtures exercise only whoami. The report records a provisional latency miss and the remaining security, operational and owner gates. No live product acceptance or production approval.

## Local Phase 5 update · 15 December 2026

The [Phase 5 engineering review](engineering/mcp-phase-5.md) covers admission limits, revocation retries, bounded dependency waits, safe logging, local measurements and rollback. The pilot still exposes only whoami. The standard consent browser command needs a direct local rerun. Hosted acceptance and production rollout remain separate owner decisions.

## Local Phase 4D–4G update · 15 December 2026

The reconstructed scope continues from `afc3863` on `feat/mcp-oauth-compatibility`. [The runbook](engineering/mcp-registration.md) covers onboarding, containment, retirement, replacement and rollback. [The acceptance matrix](engineering/mcp-client-compatibility.md) distinguishes local evidence from hosted checks.

- **4D** Only ChatGPT and hosted Claude have reviewed endpoint pairs. Their registration and callback identities remain pinned. Gemini, Grok and Meta Muse are outside the active catalog.
- **4E** The Director sees automatic registration status separately from staff policy. The read-only endpoint uses the existing host and role guards. A trust change can suspend a registration. Re-enabling the application never revives suspended or revoked IDs. Recovery uses a separately approved static connection and fresh consent.
- **4F** DCR remains deferred. Registration and management are explicitly disabled in the provider.
- **4G** Local verification passed 549 API tests, 23 database and RLS tests, 32 web unit tests, eight Chromium consent journeys and 40 Connected Apps Playwright checks including two synthetic sign-in setups. The 652 checks use disposable test stores where required. Metadata retrieval and the browser’s connector responses were simulated. No live host or operational capacity claim follows from these checks.

Only `whoami` is exposed. No new migration, runtime switch, registration write route or vendor credential was introduced. Phase 5 operations and any live acceptance remain separate work.

## Local Phase 4A–4C update · 15 December 2026

[Decision 0003](engineering/decisions/0003-mcp-client-trust-and-registration.md) retains the two static clients and optional exact-document CIMD. Only `whoami` is active. [Compatibility evidence](engineering/mcp-client-compatibility.md) covers ChatGPT, hosted Claude, Gemini, Grok and Meta Muse. Live vendor acceptance remains pending. No public registration or additional application is enabled. See the [current runbook](engineering/mcp-registration.md) for local verification and recovery. The release notes below describe the earlier pilot.

Local verification on `6daf30a` plus the Phase 4 changes passed with pnpm 12.23.0. The final runs included 538 API tests, 23 database and RLS tests, eight Chromium consent journeys, four settings tests and 34 Connected Apps Playwright checks including two local sign-in setups. PostgreSQL and Redis were disposable. Hosted documents and connector UI responses were simulated. The workspace build, typecheck, lint, formatting and Knip also passed.

A cold-start race caused two replicas to retrieve the same document. The regression reproduced a cache fill between SQL lookup and lease acquisition. The fix rechecks the SQL digest once before consuming another retrieval attempt. A cache entry alone cannot authorize a client.

## Original pilot status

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

## Historical deployment and client checks

The demo moved to `demo.cpsdesk.com` on 16 December 2026, and the steps below use that address. Connectors made for the earlier one must be created again.

Use the existing **demo-api** Coolify resource and its normal API Dockerfile. Point it at `feat/mcp-connected-apps` for a test deploy. Leave main, the web deployment and the legacy portal alone. The owner prepared the runtime settings and routing. No database migration, frontend deployment or imported credentials are needed.

1. Keep `MCP_PILOT=true` on demo-api only. Use the same runtime-only `MCP_COOKIE_SECRET` on every replica (at least 32 characters). The existing `REDIS_URL` and `BASE_DOMAIN=cpsdesk.com` must be set. Keep TLS termination, Host preservation and routing of /api and /.well-known to demo-api. Never print the secret.
2. Verify the [authorization server](https://demo.cpsdesk.com/.well-known/oauth-authorization-server) reports the exact demo issuer and the [protected resource](https://demo.cpsdesk.com/.well-known/oauth-protected-resource/api/mcp) reports the URL below. An unauthenticated JSON POST should return 401 with a Bearer metadata challenge.
3. Sign in as demo staff in the same browser used for authorization. Create a custom connector using **https://demo.cpsdesk.com/api/mcp** with OAuth, public client authentication (none), PKCE S256, scope `whoami` and the MCP URL as resource. Use a separate static client ID for each app. Leave the OAuth client secret empty. The cookie secret belongs only on the API.
4. For [ChatGPT](https://developers.openai.com/plugins/build/auth) use `cpsdesk-chatgpt` with callback `https://chatgpt.com/connector_platform_oauth_redirect`. For [Claude](https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp) choose the custom OAuth client option with `cpsdesk-claude` and callback `https://claude.ai/api/mcp/auth_callback`. If a client requires a different redirect, a secret or automatic registration, report the requirement. Do not substitute a wildcard.
5. Check denial first, then approve after checking the displayed app, account and agency. List tools and call `whoami`. Expect only the agency name, display name and capability. If practical repeat after 15 minutes to exercise refresh. Disconnect and verify a new call cannot retrieve data without authorization. Report each step and any visible error without query strings, cookies, codes or tokens. Record unobserved steps as unverified.

## Architecture and limits

- The [official SDK](https://github.com/modelcontextprotocol/typescript-sdk) server 2.5.0 and [oidc-provider](https://github.com/panva/node-oidc-provider) 9.16.1 are runtime dependencies. The provider handles the OAuth protocol. Static registration is limited to the two planned clients. No dynamic registration or outbound metadata retrieval. The tool uses a fresh handler on each request.
- Only the resolved demo agency is eligible. The pilot serves its own script-free consent page in six languages, using the existing portal session and CSRF checks. The consent ticket is bound to the interaction and session and consumed once. The protocol routes use a separate authentication policy. Browser cookies cannot supply a bearer identity.
- Each provider instance has its own memory by default. Cross-instance exchange initially failed, so the pilot stores expiring state in agency-prefixed Redis, with hashed lookup IDs and atomic consumption. Authorization codes last 90 seconds, access tokens 15 minutes and grant bindings at most 30 days. Only opaque credentials are exposed. The provider uses an ephemeral internal RSA key per instance. ID tokens are outside the pilot.
- The tool checks live staff status under PostgreSQL RLS and verifies the originating portal session has not been revoked. Explicit sign-out invalidates the associated grant. Revoking either OAuth token invalidates the family. Whether each external app sends revocation when disconnected is unverified. There is no production grant ledger or management UI yet. Use synthetic data only.
- To stop access, set `MCP_PILOT=false` and redeploy all demo-api replicas or restore the previous image. Check metadata and MCP return 404 and browser sign-in still works. Disabling routes does not erase Redis state. For incidents, invalidate affected grants before re-enabling. Do not flush shared Redis.

## Verification

Use Docker, OpenSSL, pnpm and Playwright Chromium. Tests use disposable PostgreSQL and Redis containers, two full Nest/Fastify replicas within one process behind local HTTPS proxies, and locally generated TLS certificates. The proxies forward both /api and /.well-known to the API and handle browser callbacks locally.

```sh
pnpm --filter @cpsdesk/api exec vitest run --maxWorkers=1 test/api/isolation/mcp.test.ts test/api/auth/auth.test.ts test/unit/mcp-config.test.ts test/unit/whoami.test.ts
pnpm --filter @cpsdesk/api test:consent
pnpm --filter @cpsdesk/api typecheck
pnpm --filter @cpsdesk/api build
```

Release 1 local checks passed on 13 December 2026. The targeted API and unit suites passed 36 tests. All eight Chromium journeys passed with axe WCAG 2.1 AA checks on the refactored implementation. API typecheck, API build, Knip, and changed-file lint and formatting passed. The earlier database RLS run passed 14 checks. Full regression, deployment, real-client testing, separate-process recovery and load testing remain outstanding. Earlier root lint and formatting runs also scanned unrelated worktrees and local caches. Keep those files unchanged.

## Release 2 local work · 13 December 2026

PR #33 merged at `4272410`. Local branch `feat/mcp-staff-pilot` started at `93fee54` and was rebased onto that merge. All three patches matched in git range-diff. No deployment or external smoke tests. The live OAuth scope and registry remain limited to `whoami`. Keep both external client rows pending for the owner's results from https://demo.cpsdesk.com.

- [x] `c580490` shares page permission keys with the browser, carries internal MCP identity separately from the public output, and computes per-operation consent ceilings. Approval captures only currently available scopes. Discovery and execution re-read the active staff member and live permissions. ESLint restricts database and repository imports in tool adapters.
- [x] `fa3f50c` adds unregistered company search and overview handlers. Search matches company names only because matching contacts would disclose information through results and counts. Overview adds the creation date. The browser keeps its broader search.
- [x] `d131e0b` adds unregistered project list and detail handlers. Project reach and manager access are separately capped. Only live published phase titles and due dates are included, even for the Director. Shared strict contracts bound pages to ten rows.
- [x] Persist versioned identity-only approvals and enforce personal disconnect on call and refresh. See the grant notes below.
- [ ] Persist Director policy and connect expanded consent ceilings to the grant lifecycle. The four handlers currently take internal policy and consent snapshots in tests. Never accept these from tool arguments. They have no live transport registration.
- [ ] Add meetings, notification metadata and separately authorized dashboard contributions. Complete audit capture, budgets, error mapping, response byte limits, management UI, rollback and load verification. Finish Release 1 compatibility checks before expanding live discovery or calls.

Local verification passed 69 tests across ten targeted unit and API files, including Testcontainers, two-replica OAuth, direct calls to an unlisted tool, cross-agency data, promotions, stale discovery and strict output schemas. All eight local Chromium consent journeys passed with axe. After extracting milestone paging and sharing query types, the affected 11 tests passed again. Contracts and API typechecks and builds, Knip, changed-file lint, formatting and staged secret scans passed. Knip reported an existing web CSS configuration hint. The rebase changed only the unrelated web logo preview compared with the tested tree. The first three commits introduced no migrations, dependencies or new environment variables. Full regression and deployment remain outstanding.

### Durable pilot grants and personal connections

- `e30735c` adds migrations 0051 and 0052. PostgreSQL stores the hashed provider identifier, versioned approval, originating tenant session, application, fixed 30-day expiry and revocation. Forced RLS and restricted update privileges protect the ledger. Session revocation blocks grants. Physical session deletion cascades, so this ledger cannot replace independent audit history.
- `37091c1` adds browser-only GET /api/me/connected-apps and DELETE /api/me/connected-apps/:id on the pilot host. Only the signed-in staff member can list or disconnect their own grants. Redis still holds expiring provider records. Grant lookup requires the matching active PostgreSQL approval. Disconnect works without clearing Redis or affecting sibling connections.
- Apply both migrations before running this branch. Existing Redis-only approvals need fresh consent. Avoid mixed Release 1 and Release 2 replicas as the original replicas accept legacy bindings. Disable the pilot during cutover or rollback and invalidate old pilot bindings before restoring the older code. No new runtime settings. No deployment performed.
- Verification passed 16 database checks, 53 targeted API and unit tests, one additional stored-consent schema test and eight Chromium journeys with axe. API, database and contracts builds and typechecks passed, along with staged lint, formatting, secret scans and Knip (existing CSS hint). The first disconnect test sent HTTP Origin, so the HTTPS guard correctly refused it. The corrected test uses the issuer origin.
- The original staff controls plan covered Director policy, bulk revocation, last-use tracking, independent audit retention and six-language management screens. Keep the live registry limited to whoami until the owner supplies both real client results.

### Director controls and Connected apps screens

- `3ed60da`, `ff824ee`, `203be5b`, `ba7e2f4` and `3c7c0e2` implement the agency policy with forced RLS, enforcement at consent, refresh and call, Director routes with audited revocation, and both screens in six languages.
- Changed from the plan: earlier approvals are revoked by the Director's first save, not by a migration. A database trigger closes connections when an agency is suspended. No disconnect preview, no last-use date and no per-capability choices. The demo account switcher can still act as the Director.
- Apply migrations 0053 and 0054 before running. Deployments migrate after the new container starts and a failure does not fail the deploy, so check the log for "Migrations applied."
- Verification: full API suite 1101 of 1101 with three workers (the default worker count timed out on this machine), database 71, web unit 400, browser 104 passed with 8 skipped, eight consent journeys, typecheck, build, lint, formatting and Knip. The new screens' browser journeys use stand-in responses because the pilot only answers on its HTTPS host. No test races a consent against a shutdown.

### 14 December 2026 · Staff controls review fixes

- `cd4f4f3` rejects invalid stored selections and unknown bulk targets before revision changes. The revocation query lives in a repository.
- `4a2147c` confirms policy reductions even at zero displayed connections, requires DISCONNECT for agency shutdown and separates the personal disconnect dialog.
- 49 targeted API and unit tests passed. Both typechecks, API build, changed-file lint, formatting and staged secret checks passed. After two local sign-in setup failures, a freshly built API on a separate port passed 30 Playwright checks including setup. Management responses were mocked in Playwright. No live compatibility results.
- Demo is temporary for testing. Before production, replace demo-only routing with tenant-specific issuer and resource selection, retain default-off agency controls, isolate credentials and retire demo access. Keep live tools at whoami pending compatibility and release checks.

### 14 December 2026 · Local Release 2 continuation

- Demo is temporary for owner compatibility testing only. The deployment section above describes the historical Release 1 build. This branch requires migrations 0051 through 0056. No deployment, push, merge, CI monitoring or remote DB work. ChatGPT and Claude remain pending. Keep only whoami registered until both real clients complete the Release 1 matrix.
- The pilot switch remains MCP_PILOT. MCP_COOKIE_SECRET is shared by replicas and derived separately per agency and host. Unset MCP_AGENCIES selects only demo. For eventual production use a comma-separated allowlist of non-demo subdomains and disable DEMO_MODE. Start with one agency and keep staff access off until the Director explicitly enables it. Changing cookie derivation invalidates in-flight interactions. Restart those from the client.
- Apply 0055 and 0056 together with pilot routes off. The append-only mcp_tool_calls ledger has forced tenant RLS. Retain 12 months independently of grants, prune in batches of 5,000. Last use includes successful calls only. Unknown operation names collapse to unknown. Never persist arguments, raw tokens, RPC bodies or outputs. Personal history is actor-bound. Agency history requires events.view.
- Redis budgets per 60 seconds for agency, app and grant are 300, 150 and 30. Concurrent caps are 24, 12 and 3 with 15-second leases. SDK requests have a 10-second deadline and 64 KiB output limit. Authentication requires Redis. Reject requests when authorization or audit is unavailable. No cached authorization fallback. Reassess costly operation budgets before registering additional reads.
- Schedule reads share meeting visibility, limit notification metadata to calendar and projects, and require dashboard access plus separate consent and live permissions for each count. All seven non-identity adapters remain unregistered and use internal approval snapshots only. No expanded grants or additional scopes are issued.
- Rollback drill uses a disabled replica, verifies discovery and MCP return 404 and checks browser session access. During a real rollback disable on every replica before switching images, revoke affected grants, preserve history and prevent older Redis-only code from accepting previous bindings. Do not flush shared Redis.

Local commits: 6a8d91a (ledger), a4ff71f (contracts), 0632139 (adapters), 45bd647 (OAuth, calls and audit) and ad5c3f9 (screens). Only the local branch changed. Verified the final tree matches the tested content after grouping the issuer and caller changes.

Verification on 14 December: 71 DB tests followed by 15 RLS and retention checks after adding explicit tenant scoping. The full API run passed 1,104 tests across 137 files. It started before the last test additions. A separate 43-test focused run passed all five files including the extra isolation, unavailable Redis, failed audit insert, cancellation, timeout, size, quota and rollback cases. Browser session median across 15 local samples per condition was 19.6 ms alone and 20.8 ms alongside two concurrent MCP calls, using two in-process replicas. This is a small synthetic probe. Web unit tests 400, consent journeys 8, Connected Apps Playwright 30 including setup and Tracking Playwright 6 including setup passed. Management and activity browser responses were simulated. Workspace typecheck and build passed. ESLint and formatting passed for apps and packages. Commit hooks including Gitleaks passed. Knip reported a CSS configuration hint and Vite warned about large chunks.

Outstanding: owner compatibility on temporary demo, production provisioning and separate-process recovery and capacity tests. Complete wider policy selections and durable operation consent before activating further tools. Keep writes and clients deferred. No remote actions.

### 14 December 2026 · Local OAuth client identity separation

The [registration plan](engineering/mcp-registration.md) and [identity decision](engineering/decisions/0001-oauth-identities.md) describe the next release. Phase 1 separates the application IDs that govern Director policy, labels, durable approvals, history and budgets from exact OAuth client IDs used by the provider. The static registry requires a one-to-one mapping until exact durable client bindings are available. The two production profiles, their callbacks, discovery, MCP_PILOT and the whoami-only scope and tool remain unchanged.

The baseline at b177b04 passed 67 targeted tests. After the change, 72 tests in 14 MCP unit and API files passed using disposable PostgreSQL and Redis. The new integration fixture changes one OAuth ID only in tests and checks policy, history, refresh, rejection of a wrong client and disconnection across replicas. All eight local Chromium consent journeys passed with axe across six languages. API build and typecheck, ESLint, formatting and Knip passed. Knip reported the existing web CSS configuration hint.

Real ChatGPT and Claude checks and full repository CI remain pending. No automatic registration is active. Stop here for owner approval before Phase 2 storage or any remote action.

### 17 December 2026 · Local groundwork for access by area

[Decision 0006](engineering/decisions/0006-mcp-access-by-area.md) replaces the single-scope pilot model and the earlier write rules. This step adds area scopes, the choice on the approval page, the Director's switch per area, the tool registry and a request ID on each recorded call. Migration 0066 adds one nullable column. No area is released, so discovery, consent and tools stay at `whoami` in production. The seven unregistered readers now use areas instead of tool names.

The next step registers the read tools. It should wait for a real ChatGPT and Claude connection to complete the `whoami` check. Confirmation references and the marking of changes made by an app arrive with the first tool that changes data.
