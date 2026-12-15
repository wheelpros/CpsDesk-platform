# MCP rollout evidence review

**Operational status · 7B–7H pending.** Keep the pilot off. No signed decision or live observation is supplied here. Follow the [readiness review](mcp-phase-7.md) for release blockers and rollback. This offline comparison only reads sanitized JSON.

```sh
node scripts/mcp-readiness.mjs rollout reviewed-plan.json < completed-stages.json
```

Use an independent plan with the exact 40-character lowercase Git `revision`, a `fallback` object with previous API and web image digests (`api` and `web`), and an ordered `stages` array. Each item has `stage`, a unique opaque `decision` reference and a reviewed fleet `manifest` in the [7A format](../../scripts/fixtures/mcp-manifest.json). Supply exactly the completed prefix under review, starting at 7B.

Input is an ordered JSON array with a record per planned item. Each has `stage`, `revision`, `decision`, `start`, `end`, `checks` and the listed stage fields. Use UTC timestamps including milliseconds and Z. Completed windows must be chronological and disjoint. Each named check must be explicitly true and traceable to a reviewed source. Keep source material, people, tokens and sensitive identifiers outside the input. See the [fixture builders](../../scripts/mcp-rollout-fixtures.mjs) and [synthetic cases](../../scripts/mcp-rollout.test.mjs) for the exact shapes. The fixtures return `manifest` for the reviewed plan file and `rows` for standard input. They cannot be submitted as measured evidence.

Exit 0 compares only the submitted stages. Exit 1 identifies discrepancies. Exit 2 rejects incomplete or malformed evidence. Neither the tool nor an example signs a record, verifies its origin or authorizes the next stage. Reviewers must check the referenced decisions, scope, validity, actual samples and exceptions independently.

## 7B · Preparation

DevOps and the DBA reconcile the observed `release` with both flags disabled and the tested `fallback` pair with the reviewed prior images. Record `backupAt` and `restoredAt` for a backup and isolated recovery exercise within the window. Include a representative peak and a full job cycle.

Checks are `scope edge schema redis clocks alerts peak jobs recovery replay onCall`. Verify recovery objectives and reconciliation of later revocations and consumed refresh tokens. Hold on missing proof, drift or failed alerts. Undo only separately approved preparation changes.

## 7C · Disabled release

Use the exact 7B manifest. Record the last API and worker readiness times (`apiReady`, `workersReady`) before the web readiness time (`webReady`). Include the full 7A `fleet` array for both flags off. The proposed attended hour starts when web is ready. Require a busy interval, valid database health body and route denial even with previously issued credentials.

Checks are `engineering acceptance infrastructure rollback deployment schema drain attended busy login sessions queues deduplication`. The first four refer to signed gates 1–4. Deployment has its own decision. On regression, contain ingress and verify shutdown before any separately approved version rollback. Preserve the expanded schema.

## 7D · Static pilot

The plan item adds `application`, either `cpsdesk-chatgpt` or `cpsdesk-claude`. Only one reviewed synthetic agency and one static client are eligible. Keep CIMD off. The proposed minimum is 24 hours. Record `fleet` and one entry per target in `journeys`. Each entry contains the target, observed client ID, scope, exact tool list and HTTP statuses for exchange, call, refresh, disconnect and subsequent use of the old credentials. See `journeys()` in the fixture builders. Never include the credentials themselves.

Checks are `activation vendor syntheticRoster closedPolicy director isolation denial audit peak jobs reconsent`. Verify the complete staff roster and controlled enrollment. Confirm actual identity and tool response against the approved synthetic account separately. A Director policy alone cannot limit access to named staff. On failure, withdraw the affected grant while the management path is available, then contain the agency or stop the pilot.

## 7E · Optional client metadata

Record a decision even when staying static. For deferral, repeat the static plan manifest, include the observed `release` and only the `deferCimd` check. A deferral supplies no CIMD acceptance.

For an approved CIMD review, require the same agency and application, both flags enabled, and another 24 hours. Supply `fleet` and `journeys` with the [pinned document URL](mcp-registration.md) as client ID. The comparison makes no network request. Recheck both document origins because resolution is fleet-wide.

Checks are `activation vendor bothOrigins egress pins cold warm expiry busy denial status recovery staticFallback`. Require fresh static consent for fallback. Retain grant history and stop the pilot if trust is uncertain.

## 7F · Stabilization

Freeze the exact manifest from 7E, including a static deferral. Supply the [7A observation array](mcp-phase-7.md#observation-evidence-for-7f) as `days`. Start at midnight UTC on the first full observation day after the pilot window. End at midnight following the last day. Include every full day, at least seven contiguous days and a representative peak. Extend the period for sparse traffic. Never manufacture samples.

Checks are `continuation monitoring support headroom incidents drills`. Reconcile alerts, audit coverage, portal latency and support incidents with source data, including shorter intervals and the time between stage windows. Hold expansion if any day, alert, capacity reserve or drill fails.

## 7G · Expansion

Use a [cohort manifest](mcp-phase-7.md#cohort-evidence-for-7g). Preserve the prior roster, approved mode, targets, control, stores and artifacts. Add one agency in the first group. Every further group needs another 7G decision. Supply the complete `fleet` and per-agency `observations` under the new manifest covering the same fresh 7F window. No pooled totals or reused weeks.

Record the separate group withdrawal rehearsal in `rollback`. Include each agency and target once. Require session success (200) everywhere, continued call and refresh success (200) for retained agencies and rejected bearer (401) and refresh (400) for withdrawn agencies before route removal. Verify route denial after removal separately.

Checks are `expansion staff director capacity clients isolation support incidents drills`. Hold on a missing group decision, inadequate reserve or any cross-agency impact. Remove the newest group first when safe.

## 7H · Acceptance and handover

Use the [unsigned decision and observation template](mcp-decision-template.md) outside the repository. The final manifest must match the last observed scope exactly. Accept only a specifically reviewed scope after 7F or the latest 7G. A 7H record directly after 7F covers one agency and grants no expansion.

Supply the observed `release`, original static `application` ID, tested `fallback` pair and ordered `priorDecisions` references from all previous entries. Record the actual `nextShift` acknowledgment within the handover window and a future `nextReview`. An expired review holds the comparison.

Checks are `security privacy operations support alerts emergency archive limitations production`. Validate each signature, evidence reference, exception, observation source and operational owner externally. Keep production closed when the approval chain is incomplete. The command has no network, deployment, signature or flag operation.
