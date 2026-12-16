# MCP Phase 7A readiness review

**Hold production, pilot activation and hosted tests.** On 15 December 2026 UTC, [PR 43](https://github.com/wheelpros/CpsDesk-platform/pull/43) merged into `main`. The [Phase 6 acceptance report](mcp-phase-6.md) recommends a hold. The local changes display the reviewed client hostname, exercise shutdown and recovery, add offline comparisons and correct operator guidance. Existing clients, scopes, pins, lifetimes, policies, schema, flags and workflows are unchanged.

## Evidence at review

- PR head `3a12b9542f92a5cede50e49c4d9ad05190aa14fe` passed [CI](https://github.com/wheelpros/CpsDesk-platform/actions/runs/49546392126) and [CodeQL](https://github.com/wheelpros/CpsDesk-platform/actions/runs/49546392465).
- Phase 6 merge and initial test base `f33485021b4a8505c4cb261ad855b8875b9e835e` passed [CI](https://github.com/wheelpros/CpsDesk-platform/actions/runs/49548569055) and [CodeQL](https://github.com/wheelpros/CpsDesk-platform/actions/runs/49548568902). These checks predate the local patch. The owner creates the PR and needs fresh results for its head and merge.
- Merge CI reported 1,259 API passes, 77 database, 412 web, 16 theme and 20 permissions. The opt-in capacity probe was skipped. Chromium shards reported 467 passes and 18 skips. The four shard logs show 2, 6, 3 and 7 skips. The source conditions account for 13 viewport variants (five login slideshow and eight app shell), four tenant-specific variants (two branding and two notifications) and one desktop-only demo reload. This reconciles the aggregate. Confirm individual skips against the candidate reports. The separate API consent suite requires its own evidence.
- CodeQL reported zero findings. The high-severity dependency gate leaves six moderate and two low advisories to review. Image scans ignore unfixed issues and two Caddy exceptions in [the scan policy](../../.trivyignore.yaml) expire on 31 December 2026. Require dated disposition, rescans and immutable API and web digests for both candidate and fallback.
- Phase 6 separately records 597 focused API, 24 database and 412 web passes. Standard consent passed 8/8 and the final local browser suite 18/18. Connected Apps passed 39/40 initially, then four disconnect cases and two setups passed after the locator correction. Do not count this as a second full run. The two active tenants and excluded control shared disposable infrastructure. No hosted client was accepted.

### Current review branch

[PR 44](https://github.com/wheelpros/CpsDesk-platform/pull/44) changed the Connected Apps UI, translations and browser expectations. Its head `e2b033f` passed [CI](https://github.com/wheelpros/CpsDesk-platform/actions/runs/49566433490) and [CodeQL](https://github.com/wheelpros/CpsDesk-platform/actions/runs/49566433457). Its merge `7a626d5f9ec09557e2a4a5587d2b5938032d4b96` retained the Phase 6 merge and passed [CI](https://github.com/wheelpros/CpsDesk-platform/actions/runs/49568757153) and [CodeQL](https://github.com/wheelpros/CpsDesk-platform/actions/runs/49568757317). The merged browser shards reported 474 passes and 18 skips. Those checks cover the upstream changes. The Phase 7 work from `feat/mcp-phase-7-readiness` then merged on 15 December 2026 UTC as [PR 46](https://github.com/wheelpros/CpsDesk-platform/pull/46). Its head `16a8d94` passed [CI](https://github.com/wheelpros/CpsDesk-platform/actions/runs/49581351264) and [CodeQL](https://github.com/wheelpros/CpsDesk-platform/actions/runs/49581351083), and its merge `05426e1` passed [CI](https://github.com/wheelpros/CpsDesk-platform/actions/runs/49584222961) and [CodeQL](https://github.com/wheelpros/CpsDesk-platform/actions/runs/49584222915).

[PR 45](https://github.com/wheelpros/CpsDesk-platform/pull/45) added branded consent and same-tab sign-in. Its head `02eeab3` passed [CI](https://github.com/wheelpros/CpsDesk-platform/actions/runs/49571252284) and [CodeQL](https://github.com/wheelpros/CpsDesk-platform/actions/runs/49571252256). The review branch includes the original Phase 7A work adapted to the merge `44e27df218b1132ef11b2a4a30337036655db9a9`, which passed [CI](https://github.com/wheelpros/CpsDesk-platform/actions/runs/49573916739) and [CodeQL](https://github.com/wheelpros/CpsDesk-platform/actions/runs/49573916799). Use the branch directly. Do not also apply the earlier patch.

- The previous portal test timed out waiting for an active registration message that PR 44 intentionally removed. The [updated journey](../../apps/api/test/browser/portal.browser.ts) checks the Director’s actual registration response against the shared contract, including active status for the expected application and a no-store response. It checks the enabled switch and the visible, associated connection count in all six languages. It still verifies sign-in, consent, `whoami`, disconnect and subsequent access and refresh denial.
- On the PR 44 base with Phase 7A, the frozen offline install, workspace build and type checks passed. The local consent and portal suite passed 18/18, and all six portal cases passed again with the expected application ID independent of the client ID. Connected Apps passed 46/46 with no retries, including two sign-ins. The isolated harness used an ephemeral API, seeded PostgreSQL Testcontainer, Chromium and the repository’s Vite setup. Connected Apps uses controlled responses. The standalone portal suite uses real local API routes with simulated vendor metadata and loopback callbacks.
- On the PR 45 base with Phase 7A, the build (6/6), type checks (10/10), changed-file formatting and lint, and Knip passed. All 59 focused API tests, 18 redirect tests, 24 offline tests and 18 consent and portal cases passed. The consent file logged a Redis connection timeout during concurrent setup. Its 12 cases passed again alone without that warning. These are repeat cases. The provider also warned about body parsing and the SDK noted JSON response limits. Vite reported bundle and annotation warnings, and Knip retained its CSS hint. The signed-out browser check now runs on the actual sign-in page. The authenticated view retains the agency name, logo and theme alongside the approved hostname display.
- The earlier full API and database counts below belong to the initial base. The owner declined further performance runs and retained the current denial, retention and session behavior pending formal decisions. Neither the branch nor a passing PR authorizes the pilot.

### Reproduce the focused review

Use the locked workspace on an isolated machine with disposable Testcontainers, synthetic fixtures and local Chromium. The integration suites run existing migrations in the temporary databases. Use the repository’s test configuration and loopback callbacks only.

```sh
pnpm build
pnpm typecheck
pnpm --filter @cpsdesk/web exec vitest run src/features/auth/sign-in/safe-redirect.test.ts
pnpm --filter @cpsdesk/api exec vitest run --maxWorkers=1 \
  test/unit/mcp/consent-page.test.ts test/api/isolation/mcp-agencies.test.ts \
  test/api/isolation/mcp.test.ts test/api/isolation/mcp-release.test.ts \
  test/api/isolation/mcp-withdrawal.test.ts test/api/isolation/mcp-lifecycle.test.ts
MCP_LOCAL_PORTAL=1 pnpm --filter @cpsdesk/api test:consent --maxWorkers=1
pnpm run test:mcp-readiness
```

Set `PLAYWRIGHT_CHROMIUM` to the local executable if needed. The consent suite is separate from the regular API suite. These commands exclude the opt-in capacity probe.

## Earlier local evidence on the Phase 6 merge

On 15 December 2026 UTC, the isolated checkout used Node 24.22.3 and pnpm 12.23.0 with the frozen lockfile. CI targets Node 22. No dependency version changed. Only disposable Testcontainers ran existing migrations. Both local browser fixtures and replicas used synthetic identities. Public callbacks terminated on loopback.

- The workspace build, type checks, formatting, ESLint and Knip passed. Vite reported bundle size and upstream annotation warnings. Knip retained its CSS configuration hint. The root commands `pnpm run test:mcp-readiness` and `pnpm run mcp:readiness` expose the standalone checks.
- Unit tests passed 479 API, 412 web, 16 theme and 20 permissions cases. The new hostname assertions failed before the display change and passed afterwards. All 24 offline tests passed. The separate recorded latency replay still returns HOLD on pair 2.
- Focused integration passed 24 database tests and 68 MCP API tests. The latter include 50 lifecycle, agency, recovery and core cases plus 18 release, protocol, CIMD and drift cases. The release test checks real HTTP responses on two sequential instances for each mode. Image digests and store aliases are fixtures. The checker cannot certify an actual deployed fleet.
- Chromium 156 passed 18/18 consent and portal journeys in six languages with local callbacks and simulated vendor metadata. A separate rendering check exercised 12 desktop and phone layouts, keyboard order, bidirectional isolation and axe. No hosted product was used.
- The restart regression covers a committed revocation across replacement and fresh consent. The original unrevoked control still works after re-enabling. These cases share stores. They cannot establish failover safety or restored replay history.

### Follow-up verification

- All 1,272 standard API tests passed across batches, including 479 unit cases and 104 MCP isolation cases. The 77 database tests also passed. The separate opt-in capacity case is excluded from these totals. Counts use distinct test files with a completed pass, never the number of attempts.
- The four-worker run hit setup timeouts on 45 cases across MCP, recovery, schedule and team dashboard. After stopping the batch, all four files passed with two workers. Docker could not bind a temporary port for the identity suite. Both cases passed alone. Redis connection timeouts appeared during concurrent setup. The reruns used the original assertions. Treat the split result as local evidence and recheck the complete candidate in CI.
- All 40 Connected Apps Playwright cases passed with one worker and no retries. The count includes two agency sign-ins and 38 desktop and phone journeys. The temporary harness used system Chromium, Vite, a loopback API and a freshly seeded Testcontainer. It allowed 120 seconds per test and 30 seconds per expectation. The suite uses controlled Connected Apps responses. Keep this evidence separate from the real local consent flow and hosted acceptance.
- The new withdrawal and release files passed again in isolation without the Redis timeout warnings. The identity rerun also showed no such warning. These retests add no cases to the total.
- The owner approved one run of the existing loopback capacity probe with synthetic data. On the original checkout at `de28bad`, the functional case passed, including the expected 429 and a subsequent healthy portal read. Two replicas shared one process. At 30 baseline reads, 30 mixed reads and 60 tool calls, p50/p95/p99 in ms were 15.78/115.54/128.77, 18.15/40.01/65.45 and 32.10/98.45/131.37 respectively. The short mixed interval recorded 68 requests per second, 44 ms event-loop p99 and +3 MiB RSS.
- **Hold on latency.** Mixed p95 improved by 75.53 ms, but the baseline missed the proposed absolute limit by 40.54 ms. The relative-only checker initially accepted this pair. The revised portal and observation checks reject it. This small sample cannot identify a cause or establish sustained capacity. Preserve the separate Phase 6 regression. Operations should examine runtime pauses and database waits before a separately approved representative test.
- **Sustained local latency passed (16 December 2026).** Two API processes and two load processes ran three alternating pairs of five-minute windows, with 10 portal reads a second and 3.5 `whoami` calls a second in one agency. Portal p95 was 33.03 to 35.68 ms alone and 35.98 to 36.48 ms with app traffic, an increase of 0.79, 1.16 and 3.45 ms. All 18,000 portal reads and 3,150 calls succeeded with no throttling. Run it with `pnpm --filter @cpsdesk/api test:latency` after a build. It ran on one Windows PC over local HTTP, so it doesn't replace a hosted measurement. Several agencies at once, shared addresses, repeated OAuth traffic, the 60-minute soak and recovery (P2 and R3) are still pending.

- The [disabled release regression](../../apps/api/test/api/isolation/mcp-release.test.ts) first obtains a static grant and calls `whoami` successfully. Two replacement instances must then return 404 for access and refresh and reject all checked discovery, protocol, consent and management requests without an HTML fallback. The callback code and credentials stay local. The CLI receives only status and public evidence.
- The [agency withdrawal test](../../apps/api/test/api/isolation/mcp-withdrawal.test.ts) closes the newest agency’s policy through the Director route before removing it from a replacement instance. Old access and refresh fail on both the original and reduced profile. Both portal sessions remain available. The retained agency keeps its policy, refreshes and calls `whoami` on both instances. This covers the application sequence on shared stores. It cannot verify network containment, a restored database or prior image compatibility.

The full four-shard browser matrix, independent security review, fresh GitHub checks, published digests, sustained capacity and restore drills remain outstanding. Production configuration and public endpoints were untouched.

## Offline checks

Use Node 22+ from the repository root. These commands require no services or project packages. The first command runs the synthetic regressions. The second must return exit 1 and identify pair 2 from Phase 6 section 6D.

```sh
node --test scripts/mcp-readiness.test.mjs
node scripts/mcp-readiness.mjs portal < scripts/fixtures/mcp-portal.json
```

Each entry contains matched portal p95 measurements in positive integer microseconds. Apply the [proposed portal target](mcp-phase-5.md) to both windows independently. Hold if either p95 exceeds 75,000 microseconds. Also hold on **any** mixed increase above the greater of 10,000 microseconds or 20% of baseline. Run 2 rose from 14.45 to 24.99 ms, exceeding the margin by 0.54 ms. Later windows cannot erase the miss. The four short bursts shared one process. Preserve all samples and get separate approval for P2 sustained testing and R3 recovery.

For already authorized, sanitized synthetic evidence, compare observations against an independently reviewed manifest. Never derive the expected roster from the responding replicas. See the [example manifest](../../scripts/fixtures/mcp-manifest.json) and the [snapshot factory](../../scripts/mcp-test-support.mjs) for complete input shapes.

```sh
node scripts/mcp-readiness.mjs fleet reviewed-manifest.json < observations.json
```

1. List every expected target exactly once. Use lowercase DNS labels for aliases, one agency, a distinct excluded control and a test domain. Record the API, web and nonsecret configuration SHA-256 digests. Compare opaque version and store aliases only. Never supply environment files, connection strings, secret values or hashes of secrets.
2. Use effective boolean flags. Require demo mode off. The first static pilot needs an explicit single agency, with CIMD off. An empty or unset enabled allowlist falls back to demo. CIMD mode is a separate comparison for an independently approved rehearsal. Use the separate cohort comparison only for a reviewed group.
3. Supply a JSON array containing one row per target. Each row carries `target`, observed `release`, `health` with HTTP status and parsed body, expected-site `issuer` as observed, `routes` and `control`. Compare the actual host independently. Include only public metadata and approved synthetic measurements. Never capture raw headers, identities, cookies, grants or tokens.
4. For enabled routes, `server`, `root` and `scoped` map to the [three discovery paths](../../README.md#deployment) in order. Include status and full parsed public JSON. Include anonymous POST status, the isolated public Bearer discovery challenge, GET status and invalid-Origin status. Reject unexpected metadata, additional scopes and registration endpoints.
5. For the excluded control, include the tested issuer, three discovery statuses, POST, authorization and an HTML fallback indicator. For disabled routes also record token, revocation, consent, management, prior bearer and refresh denials. Record statuses only. Missing observations must hold the review.

Exit 0 means the supplied comparisons match. Exit 1 identifies mismatched rows or pairs. Exit 2 rejects missing or invalid input. Both failure codes stop progression. A match cannot prove provenance, coverage outside the manifest, freshness, tenant isolation, Redis readiness, portal continuity or release acceptance. Record reviewer, UTC, SHA, evidence source and exceptions separately. This CLI has no network or deployment action.

### Observation evidence for 7F

```sh
node scripts/mcp-readiness.mjs observe reviewed-manifest.json < days.json
```

The input is an ordered JSON array of completed UTC days for a single pilot under one frozen release. See `week()` in the fixture helpers. Include `date` (YYYY-MM-DD), observed `release`, `peak` (whether the day includes a representative peak), paired `baselineUs` and `mixedUs`, `portalReads`, `successfulReads`, `mcpRequests`, disjoint counts of `unexpectedErrors` and `unexpectedThrottles`, `securityViolations` and `auditGaps`. Use aggregate counts only.

The comparison uses the proposed seven-day minimum, uninterrupted coverage, at least one peak, 99% or better portal success, unexpected errors below 0.5%, unexpected throttles below 1%, no security or audit violations and both the absolute and paired latency limits. One failed day holds the review. Below 100 attempts in either daily denominator, the tool flags insufficient ratio evidence for manual review. Never generate traffic to fill sparse days. Review shorter alert windows, gaps, incidents, evidence age and sign-off independently. Synthetic fixtures exercise arithmetic only.

### Cohort evidence for 7G

```sh
node scripts/mcp-readiness.mjs cohort reviewed-cohort.json < observations.json
```

In a copy of the manifest, replace `agency` with `cohort`, an independently approved list of 2–100 distinct synthetic labels. The upper bound comes from the existing API configuration parser. It confers no capacity or rollout approval. Retain the ordered list in `release.agencies` even in the off-state comparison. Keep the control agency outside the cohort. Include one observation per issuer per expected target. The checker validates every combination, including each issuer’s discovery documents and each replica’s control denial. Failures use one-based roster and within-agency row numbers.

Repeat the observation review after each expansion. Use the same reviewed cohort manifest and a separate file of daily aggregates.

```sh
node scripts/mcp-readiness.mjs observe reviewed-cohort.json < cohort-days.json
```

Supply one `{ "agency": "acme", "days": [...] }` record per listed agency, in any order. Each `days` array follows the 7F format, carries the complete frozen release and covers the same completed UTC dates. See `cohortWeek()` in the regression suite. The checker evaluates each agency independently. Pooled counts cannot establish a pass. Missing, duplicate or foreign agencies invalidate the comparison. A failed day, sparse data or mismatched window holds the entire group. Review evidence of the expansion time separately to exclude prior observations.

Check rollback of the newest group with the prior group preserved. No command changes membership, policy or flags.

## Decisions before advancing

- **W01 · Security and UX.** Implemented with owner approval. The page uses the hostname from the callback origin already validated against the registry. It isolates the hostname left-to-right beside localized text in all six languages, including the denial-only view. No client name or callback hostname appears on the sign-in page. Review on the release candidate before hosted acceptance.
- **W02 · Security and Privacy.** Decided by the owner on 16 December 2026. A refused consent is saved in the agency's Tracking as `connected_app.refused`, with the person and the application, and follows Tracking's retention. The bounded log event stays. If the record can't be saved the refusal still stands and `oauth_refusal_not_recorded` is logged.
- **W03 · Security and owner.** Decided by the owner on 16 December 2026. A portal session that times out, after 12 idle hours or seven days, no longer ends the applications connected from it, even when the browser returns. Signing out of that session, disconnecting, deactivation, a password reset or change that ends the session, Director removal and the provider's own lifetimes still do. The [lifecycle suite](../../apps/api/test/api/isolation/mcp-lifecycle.test.ts) covers access and refresh.
- **W04 · Support and Operations.** Provider grants last 14 days, access lasts 15 minutes and SQL listings and refresh can last up to 30 days. The connection lists now show the provider's earlier deadline and mark a connection past it as needing to be reconnected. If a listed connection stops working, verify the approved client and policy, then reconnect with fresh consent. Escalate unexpected failures without requesting credentials. Operations owns the latency miss, P2 and R3.
- **Eligibility.** Keep staff `whoami` as the only tool and scope, DCR off and existing static identities and pins unchanged. ChatGPT and hosted Claude need independent authorization and evidence per mode. A URL flow cannot qualify a static client. If neither static identity works, stop and return the choice to the owner. Gemini, Grok and Meta Muse remain deferred.

## Release and rollback gates

1. Close engineering and acceptance gaps on the exact candidate. Phase 6 Gate 4 covers hosted acceptance. Phase 7 Gate 4 covers rollback. Both remain open.
2. Require operations evidence for trusted proxy boundaries, host preservation, discovery without SPA fallback, isolated stores, forced RLS, schema compatibility, secret versions, egress, worker progress, alert delivery and sanitized logs. Rehearse restore and replay reconciliation against approved recovery objectives. Verify backup integrity and the prior compatible image pair.
3. Under separate incident authority, isolate public MCP, OAuth and discovery ingress, drain divergent replicas and protect portal access. Preserve restricted Director access for audited grant withdrawal before module shutdown when safe. If unavailable, contain immediately and keep reopening blocked. Never clear the allowlist as a stop mechanism.
4. Verify both flags off on every replacement. Check route denial, sign-in, existing sessions, ordinary reads, database body, Redis and workers. Disabling flags leaves durable grants intact. Phase 6 demonstrated reuse after restart. Reconcile every later revocation and consumed refresh before reopening. Never flush shared Redis, downgrade SQL or remove history. Require denial of old authority everywhere, then approved fresh consent, call, disconnect and denial.
5. Keep 7B preparation, 7C disabled deployment, 7D static pilot, 7E optional CIMD, 7F observation, 7G expansion and 7H acceptance behind separate decisions. Record the authorized action, named people, evidence, stop conditions and expiry at each transition. No merge or local test grants these approvals.

### Reconnection guidance for support

When a staff member sees a listed connection that no longer works, first confirm that the expected agency and application are still approved. A listing can outlast a provider grant. If the Director has withdrawn access, registration is suspended, a warning is present or the identity is unexpected, stop and refer the case to the Director or Security. Do not ask for tokens, cookies, codes or a copy of the redirect URL.

For an approved, eligible connection, have the staff member disconnect the stale entry and reconnect through the approved client. Ask them to check the agency, account, application and hostname before granting `whoami`. If the problem persists, record the UTC time, client surface and sanitized failure category through the approved support channel. Escalate any successful call after confirmed disconnection immediately.

## Handover for 7H

The release owner must reconcile the candidate revision, immutable image pair and fallback, named cohort, accepted client modes, completed observation periods, unresolved incidents, security decisions and responder acknowledgment. Require an evidence reference for every approval and an expiry or next review. Preserve all failures and any omissions alongside passes. No production acceptance has been recorded.

The historical demo URL is not verified as live. An authorized ChatGPT test requires the reviewed agency’s HTTPS origin followed by `/api/mcp`, OAuth with the approved client identity, S256, and only `whoami`. Stop on an unrecognized callback, a request for credentials outside the reviewed flow, DCR or extra scopes.

## Offline stage review

The [rollout comparison](mcp-rollout.md) checks sanitized evidence against an independent plan. All operational stages remain pending. A passing example or a matching decision reference cannot establish approval.
