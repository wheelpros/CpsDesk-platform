# MCP Phase 5 engineering review and operating plan

Reviewed 15 December 2026 UTC against [main at dca5739](https://github.com/wheelpros/CpsDesk-platform/tree/dca57390bc1b414daaaa8866b4d03d94cf9ca319). Local implementation on `feat/mcp-phase-5-readiness`. The local authorization covers Phase 5. Phase 6 client acceptance and Phase 7 rollout each require an explicit owner decision.

**Decision.** Keep the staff identity pilot limited to `whoami` as both tool and scope. Preserve static clients, opt-in hosted CIMD, public S256, consent and Director controls. The most important repair is making failed token revocation retryable without returning user data while audit storage is down. Isolate admission from the portal, bound dependency waits and record safe outcomes. No new profile, registration API, schema, flag, worker, monitoring service or package is needed. Keep production closed until the capacity, recovery and vendor gates below pass.

## Baseline and provenance

GitHub merge records, main history, workflow runs, job logs, merged code, migrations, tests and lockfile were checked. The first local tree was clean. The dependency build, API typecheck and focused suite passed before edits (171 tests in 22 files). The links below are the **merged baseline**, independent of the local work.

| Merge                                                       | Result                      | Commit  | CI / CodeQL                                                                                                                                                     |
| ----------------------------------------------------------- | --------------------------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [37](https://github.com/wheelpros/CpsDesk-platform/pull/37) | Engineering standards       | fad14fa | [pass](https://github.com/wheelpros/CpsDesk-platform/actions/runs/49366162942) / [pass](https://github.com/wheelpros/CpsDesk-platform/actions/runs/49366162903) |
| [38](https://github.com/wheelpros/CpsDesk-platform/pull/38) | OAuth identity split        | e740e2b | [pass](https://github.com/wheelpros/CpsDesk-platform/actions/runs/49410239525) / [pass](https://github.com/wheelpros/CpsDesk-platform/actions/runs/49410239477) |
| [39](https://github.com/wheelpros/CpsDesk-platform/pull/39) | Tenant client records       | ae88190 | [pass](https://github.com/wheelpros/CpsDesk-platform/actions/runs/49415791666) / [pass](https://github.com/wheelpros/CpsDesk-platform/actions/runs/49415791654) |
| [40](https://github.com/wheelpros/CpsDesk-platform/pull/40) | CIMD                        | 6daf30a | [pass](https://github.com/wheelpros/CpsDesk-platform/actions/runs/49483435090) / [pass](https://github.com/wheelpros/CpsDesk-platform/actions/runs/49483435366) |
| [41](https://github.com/wheelpros/CpsDesk-platform/pull/41) | Trust, consent and recovery | dca5739 | [pass](https://github.com/wheelpros/CpsDesk-platform/actions/runs/49495003977) / [pass](https://github.com/wheelpros/CpsDesk-platform/actions/runs/49495003988) |

PR heads also passed. The last merge reported 1,745 checks (API 1,221, DB 76, web 412, theme 16, permissions 20), 468 browser passes and 18 skips over four shards. CodeQL reported zero findings in the extended JavaScript/TypeScript run. CI includes lockfile checks, migration drift, full-history secrets, images and Compose. Audit reported six moderate and two low advisories, below the high gate. Image scans exclude unfixed items and configured exceptions. Review those before release. The separate Chromium consent suite needs an explicit run. See `.github/workflows/ci.yml:27–116` and `codeql.yml:25–46`. Re-run on the eventual PR.

**Source disagreements.** Use Node 22 and pnpm 12.23.0 from `.nvmrc` and `package.json:5` over README's older pnpm instruction. Forward both `/api` and the three registered root discovery paths. An API-only proxy misses discovery. Read the original demo-only, no-persistence notes in [MCP progress](../MCP-PROGRESS.md) chronologically. ADRs [1](decisions/0001-oauth-identities.md), [2](decisions/0002-oauth-client-storage.md) and [3](decisions/0003-mcp-client-trust-and-registration.md), [registration](mcp-registration.md) and the [compatibility review](mcp-client-compatibility.md) describe the later design. A 30-day SQL approval does not guarantee 30 days of bearer access.

## Architecture and boundaries

The first five diagrams trace existing behavior. The admission and deadline changes are marked in the last three. All client inputs are untrusted. CpsDesk owns the catalog, authorization decisions and audit.

### 1. Authorization

```mermaid
sequenceDiagram
  participant C as Public client
  participant A as Agency API
  participant B as Staff browser
  participant R as Redis
  participant P as Tenant PostgreSQL
  C->>A: MCP challenge and protected resource discovery
  C->>A: Issuer metadata then code request with resource and S256
  A->>R: Signed interaction and resume state
  A->>B: Local consent page
  B->>A: Staff session, ticket and decision
  A->>R: Bind ticket and consume once
  A->>P: Check staff, session, policy revision and client under locks
  A->>P: On allow bind provider grant and audit atomically
  A->>B: Exact callback with state and iss, code or denial
  C->>A: Exchange code with verifier and resource
  A->>R: Consume once and store opaque credentials
```

### 2. MCP request

```mermaid
flowchart LR
  H[Host and Origin] --> T[Tenant guard]
  T --> B[Bearer validation]
  B -->|denied| D[Challenge or deny]
  B -->|live principal| L[Tool budget]
  L --> S[Stateless SDK and whoami]
  L -->|limited| A[Activity repository]
  S --> A
  D -->|classified call| A
  A -->|commit| R[Release response]
  A -->|failure| F[Withhold identity]
```

### 3. Client metadata

```mermaid
flowchart TD
  ID[Exact client ID] --> S[Static binding or tenant opaque ID]
  ID -->|approved URL and CIMD on| P[Active SQL snapshot plus Redis digest]
  P -->|fresh match| V[Recheck active client]
  P -->|miss| L[Owner lease and agency retrieval limit]
  L --> D[Check every DNS result and pin public address]
  D --> H[TLS verified host and bounded JSON]
  H --> C[Validate pinned projection]
  C -->|matches or first enrollment| W[Persist and publish only as lease owner]
  W --> V
  C -->|invalid or changed prior| X[Suspend and revoke]
  H -->|transport unavailable| F[Deny resolution]
```

### 4. Token validation

```mermaid
flowchart LR
  A[Opaque access or refresh] --> R[Tenant Redis record and replay state]
  R --> C[Exact client and provider grant]
  C --> G[SQL approval hash and registration]
  G --> P[Consent ceiling, policy, session revocation, expiry]
  P --> U[Live active staff]
  U -->|access| B[Exact MCP audience and whoami]
  U -->|refresh| T[Rotate and consume once]
```

### 5. Registration lifecycle

```mermaid
stateDiagram-v2
  [*] --> Active: exact reviewed projection
  Active --> Active: unchanged digest
  Active --> Suspended: invalid or changed projection
  Suspended --> Revoked: approved retirement
  Active --> Revoked: approved retirement
  Revoked --> [*]
  note right of Suspended
    Close grants and record audit in one transaction.
    A policy change cannot reactivate the registration.
    Replacement needs separate review and fresh consent.
  end note
```

### 6. Data dependencies

```mermaid
flowchart TD
  API[Existing Nest app] --> O[OAuth service and provider]
  API --> M[MCP transport and limits]
  API --> A[Connected Apps and Director]
  O --> R[(Redis artifacts and lease owners)]
  M --> R
  A --> R
  O --> Q[Tenant repositories]
  A --> Q
  M --> Q
  Q --> P[(PostgreSQL forced RLS and audit)]
```

### 7. Multiple replicas with Phase 5 admission

```mermaid
flowchart LR
  E[Trusted TLS proxy] --> A[API A with local slots]
  E --> B[API B with local slots]
  A --> R[(Shared atomic budgets and OAuth state)]
  B --> R
  A --> P[(Shared policy, grants and audit)]
  B --> P
  X[Ordinary browser API] --> G[Existing portal limiter]
  G --> P
```

### 8. Failure boundaries

```mermaid
flowchart TD
  I[Untrusted request] --> H[Canonical host and bounded request]
  H --> L[Phase 5 admission]
  L -->|quota or store fault| F[429 or 503 before execution]
  L --> V[Authorization]
  V -->|missing proof| D[Deny]
  V -->|metadata required| N[Pinned HTTPS egress only]
  N -->|verification fails| D
  V -->|authorized call| T[SDK with cancellation]
  T --> A[Activity commit]
  A -->|failed| W[No successful response]
  A -->|durable| Y[Bounded reply]
```

## Security findings and decisions

References below use the pre-change line numbers under `apps/api/src/modules` unless otherwise noted. **Required before Phase 6** means verify the local change on the candidate revision. **Required before production** means collect environment-specific evidence before enabling traffic. No critical defect was reproduced.

| Severity and evidence                                                                                                                                                                            | Existing protection and gap                                                                                                                                                                    | Disposition and regression                                                                                                                                                                                                                                           |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| High, reproduced partial revocation. `oauth/provider/grant-bindings.ts:44–53`, [provider revocation](https://github.com/panva/node-oidc-provider/blob/v9.16.1/lib/actions/revocation.js#L62-L73) | SQL disconnect and audit are atomic. The provider could destroy the submitted token before a failed audit, losing the handle for retry. This did not establish a successful unauthorized read. | Required before Phase 6. Verify exact client first, revoke before destruction, delete the Redis grant on SQL failure and retain the access or refresh lookup for retry. Verify rollback, cross-replica denial, retry, wrong-client no-op and one durable transition. |
| High, operational exposure if restored replay state rolls back. `oauth/provider/redis-adapter.ts:39–80`                                                                                          | Expiring hashes and atomic HSETNX protect one active primary. Stale restoration, eviction or asynchronous failover can lose consumption or decision history. No deployed topology verified.    | Required before production. Verify persistence, fencing, eviction policy and failover. Disable the pilot after uncertain loss, reconcile and invalidate affected approvals before reopening. Local malformed consumption markers now fail closed.                    |
| Medium, reproduced GET Origin mismatch. `mcp/mcp.controller.ts:26–62`, `oauth/oauth.service.ts:33–45`                                                                                            | POST already checked Origin. An invalid Origin on GET reached 405.                                                                                                                             | Required before Phase 6. Return 403 on invalid Origin for MCP, keep ordinary GET 405 and discovery accessible. Preserve canonical host and challenge metadata.                                                                                                       |
| Medium, reproduced excessive request allowance. `apps/api/src/app.ts:13–36`, `mcp/transport/response-body.ts`                                                                                    | Bounded response, general 1 MB API input. A 65 KiB protocol request reached authentication.                                                                                                    | Required before Phase 6. 64 KiB parsed route input limit including form and JSON. Verify 413 before credentials and successful ordinary exchange. Preserve SDK validation.                                                                                           |
| Medium, observed contention risk. `apps/api/src/core/http/security.ts:36–64`, `oauth/oauth.controller.ts:15–40`, `mcp/limits/call-budget.ts:7–50`                                                | Global address budget can couple tenants, skips failures. Tool ceilings begin after authentication and did not aggregate one user across grants.                                               | Required before Phase 6. Isolate pilot routes, bound local concurrency and charged keys, add staff budget and accurate expiry hints. Test IPv6, another tenant, shared grants, token saturation and separate revocation.                                             |
| Medium, reproduced delayed write and open stream. `mcp/transport/streamable-http.ts:27–58`, `mcp/activity/activity.repository.ts:52–62`, `oauth/provider/oauth-redis.ts:7–21`                    | A dispatch-only 10 s timer left other waits unbounded. Failed audit already withheld data.                                                                                                     | Required before Phase 6. Cancel the reader, budget remaining time, bound SQL locks and Redis commands. Check stalled inserts, disconnect, delayed Redis and recovery. Pool acquisition and provider handoff still need a deployment deadline.                        |
| Medium, disclosure risk. `apps/api/src/core/logging/logging.module.ts:10–34`, `core/http/error.filter.ts:34` under API src                                                                       | Redaction already covered common credentials. Custom headers and raw errors could carry sensitive context. No incident established.                                                            | Required before Phase 6. Redact pilot request and response headers, URL, params and bodies. Use bounded failure events. Confirm synthetic canaries absent. Verify proxy, SDK and collector logs before production.                                                   |
| Low, lifecycle ambiguity. `oauth/policy.ts:1–12`, `connected-apps/grants/active-grants.ts:9–15`                                                                                                  | Provider grant and session default to 14 days. Refresh and durable approval are capped at 30 days. SQL can list a connection after provider state expires.                                     | Recommended improvement. Pin existing defaults and document reauthorization. Decide separately whether to change visibility or lifetime. Do not extend authority silently.                                                                                           |

### Controls retained and limits of the evidence

- **OAuth.** `oauth/provider/{issuer,provider-config}.ts:20–90`, `oauth/oauth.service.ts:46–82` and `oauth/discovery` define an HTTPS agency issuer, protected resource and root metadata. One cached provider promise per agency and host per process, evicted on initialization error. HMAC-separated cookie keys, secure signed cookies, ephemeral RSA keys for provider setup, opaque tokens and no ID-token workflow. Missing bearer avoids key generation. Code only, 90 s single consumption, public `none`, S256, exact approved callback, validated resource and audience, no passthrough. Refresh rotation and family replay denial remain. A grant cannot extend scope. Keep client-side issuer, state, verifier and resource tests on success and denial. A public client ID proves no vendor identity.
- **Consent and authorization.** `connected-apps/consent.repository.ts:21–75`, `consent.service.ts:24–93`, `grants/grants.repository.ts:60–175` and `mcp/access/authorization.service.ts:17–61` bind a ten-minute ticket to agency, interaction, staff account and session, application, exact client, registration, security digest, profile version, redirect, resource, scope, challenge and revision. One decision across tabs. Verify active staff, nonexpired session and policy under locks on approval. Later requests check live staff, revocation of the origin session, grant expiry and current policy. Ordinary browser idle expiry alone differs from session revocation. Director access remains guarded. Consent is a ceiling. The SDK handles version, method/name consistency and input schema. No arguments, raw identities from tokens or caller-chosen agency are passed into tool authority.
- **Metadata.** `oauth/cimd/{transport:11–72,destination:4–38,document:12–91,freshness:4–25,revalidation:7–73,cimd.service:27–101}.ts` admits two literal HTTPS documents. Check all DNS answers, connect to one validated public IP with verified original SNI and Host, no pooled destination reuse, redirects, compression or nested key fetches. Require 200, JSON, strict UTF-8 and ≤32 KiB. Resolve against SQL, cache the digest only, default freshness 30 s and cap 1 h. Use a 5 s owner lease, 100 ms cancellable waits, one recheck after a cold race, a 3 s service signal combined with the provider deadline (2.5 s). DNS can outlive the abandoned wait. Transport loss blocks required resolution. Unchanged, eligible issued bearer use has no network callback. Invalid or changed approved projections suspend existing registrations transactionally. An expired owner cannot publish a digest or remove its successor's lock. SQL and Redis are separate commits. Check status again after failure. Verify outbound routing and DNS restrictions before deployment.

## Traffic policy

These **provisional** numbers are implemented for evaluation. Window limits admit a burst up to the remaining quota, with no extra burst allowance. Fixed windows can admit back-to-back bursts at a boundary. The common local bound is six requests per enabled host and eight per API process across the pilot. This reduces contention on a default ten-connection pool. It cannot reserve DB connections or prevent contention from other API work.

| Operation                                                       | Prior limit per minute          | Local candidate per minute and dimension                 | Concurrent / time                                 | Rejection and evidence to collect                                                        |
| --------------------------------------------------------------- | ------------------------------- | -------------------------------------------------------- | ------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Discovery including root aliases                                | Portal address default 300      | 180 per source within agency, 600 per agency             | Common, 60 s fixed                                | 429. Measure discovery retries and cached starts                                         |
| Authorization start and resume                                  | 40 per address per route        | Each 40 per agency/source, 120 per agency                | Common, 60 s fixed                                | 429. Maintain a separate return path for in-flight users                                 |
| Consent GET and POST                                            | Portal 300                      | Together 90 per agency/source, 240 per agency            | Common, 60 s fixed                                | 429. Verify reloads and parallel tabs                                                    |
| Code and refresh                                                | 60 per address                  | Together 60 per agency/source, 180 per agency            | Common, 60 s fixed                                | 429. Measure synchronized refresh and first-use retries                                  |
| Revocation                                                      | 60 per address                  | Independent 60 per agency/source, 180 per agency         | Common, 60 s fixed                                | 429. Keep available after token quota exhaustion                                         |
| All MCP, including invalid bearer, GET, initialization and list | Portal 300                      | 300 per agency/source, 600 per agency                    | Common, 60 s fixed                                | 429. Measure challenge bursts and pre-auth audit costs                                   |
| Authenticated tool calls                                        | Agency 300, app 150, grant 30   | Retain these, add user 60 across grants inside agency    | 24/12/3/6 respectively, rolling 60 s, 15 s leases | 429 and activity outcome. Compare users, unequal client IDs, cancellation and lease loss |
| CIMD retrieval, including cold start                            | 12 per agency                   | Retain 12 per agency, one owner per document             | 60 s fixed, 5 s lock                              | Resolution fails closed. Measure hit ratio, cold waits and drift                         |
| Director controls, history and recovery                         | Portal and authorization guards | Retain existing portal configuration and revision checks | Existing API and SQL locks                        | 403/409/429 as applicable. Verify authorized recovery, contention and audit              |

**Fairness.** Use registered operations and canonical allowlisted agency hosts. Use the proxy-confirmed address with IPv4-mapped normalization and IPv6 /64 grouping, hashed in Redis. Never allocate counters for arbitrary client strings. The agency cap bounds new source keys per window. For these seven groups the sum is 2,040 admissions per agency per set of windows. Overlap of source expiry and agency renewal can temporarily increase live keys. Measure actual memory and TTLs. Stable application IDs already group OAuth clients, with additional user and grant bounds. Separate per-client quotas could penalize hosted users behind a single shared identity. Reconsider only with measured skew. No global distributed bucket shared across tenants. Per-process saturation may still shed unrelated requests. A future multi-tenant soak must measure fairness under shared NAT, rotating prefixes, parallel authentication and mixed browser traffic.

**Responses.** Redis Lua checks limits before charging. Counters expire, tool leases use Redis time and unique IDs. Release in finally, with expiry after termination. Local slots release once on finish or close. Quota replies include a rounded-up Retry-After based on the longest blocking window. Admission overload or Redis failure returns 503 with one second. Pre-admission rejects have no tool execution. Track them separately from durable activity. The general portal limiter keeps its existing outage semantics. Only enable boolean proxy trust when the last trusted hop overwrites forwarding and request ID headers and direct upstream access is blocked.

## Storage, isolation and audit

- `packages/db/drizzle/0051–0056,0058–0059`, `packages/db/src/client.ts` and tenant repositories enforce agency keys, composite ownership, forced RLS, transaction-local agency setting and restricted app privileges. `0057` is unrelated. Resolve the host before setting tenant context. Keep client lookup, locked approval, revocation and retries inside the same agency boundary. Configuration and SQL both constrain the exact client identity. Never use a metadata URL as a free-form client adapter lookup. Grant expiry, revocation and registration state are authoritative on subsequent validation. A call already authorized may complete during a concurrent change.
- `oauth/registrations/clients.repository.ts:35–76,91–166` and `connected-apps/director/policy-changes.repository.ts:50–114` maintain immutable identity, conditional transition, policy revision, affected grant closure and audit in one transaction. Retain suspended and retired history. Static legacy grants use explicit null bindings. Origin-session deletion cascades, so audit is independent. Agency and client uniqueness, provider hash, registration and timeline/actor/grant indexes already cover primary paths. Profile registration last-use updates, policy locks, counts and date searches with realistic cardinality and query plans before proposing indexes. No migration or data rewrite.
- OAuth, Connected Apps and activity repositories use transaction-local 1,500 ms statement and 500 ms lock limits in the same setting query. Neither changes portal defaults after commit or rollback. Pool acquisition, connection setup, tenant lookup and the entire transaction have distinct costs. Measure them separately. Never race a write against a timer and then report success.
- Redis holds agency- and type-separated hashed artifact keys, interactions and decision markers (600 s), codes (90 s), access (900 s), refresh and revocation markers (30 days), provider grant/session (14 days), coordination and budgets. Require positive expiring records. Verify every transaction result. The 1 s command timeout, 1.5 s connection timeout, disabled offline queue and no automatic replay of pending commands limit ambiguity. A timed-out command may already have committed. Use one consistent primary for multi-key Lua. A cluster would require a separate key-slot design. Validate no-eviction capacity and durability without changing a shared service by assumption.
- Security events use `audit_events` and the transaction being audited. Activity retains authorized actor information for restricted history, bounded operation, outcome, duration and hashed grant association. Operational logs have narrower needs. Confirm daily retention work, 12-month cutoff and 5,000-row batches for active tenants, retry backlog and inactive-tenant handling. See `modules/audit/retention`, migrations 0006/0007, 0045, 0055/0056. Neither log delivery nor a cache hit substitutes for an audit commit.

## Failure and recovery matrix

The time limits below are per operation. The SDK gets the remainder of 6 s since receipt. Fastify's 8.5 s handler deadline covers routes until raw OAuth handoff. Confirm an outer proxy deadline and body-read cap. The provider can complete a mutation after a client disconnects. Never infer rollback from a timeout. Only safe reads should retry automatically, at most twice with exponential backoff and jitter, respecting Retry-After. Start fresh authorization after uncertain code consumption, consent or rotation. Reconcile a revocation against SQL and audit and retry the same owned handle if still available. No automatic write replay, stale authorization, circuit breaker or shared Redis flush.

| Failure and affected operation                                               | Visible result and consistency                                                                                                  | Recovery, timeout, signal and test                                                                                                                                                       | Portal impact                                                  |
| ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| PostgreSQL unavailable, any tenant request                                   | 5xx, no usable principal or unaudited success. Outcome of interrupted commit can be unknown                                     | Stop admission, recover primary, reconcile grants and audit. Check health and DB errors. Drill DB outage and recovery                                                                    | Shared dependency may block portal                             |
| Slow query / lock on approval or activity                                    | 5xx after statement or lock cancellation. Rollback, no identity release                                                         | Inspect lock waits, retry read after relief. Test held activity lock at 500 ms and statement bound at 1.5 s                                                                              | Possible latency                                               |
| Pool exhaustion                                                              | 503 on admission saturation or upstream timeout. Pool wait can outlast HTTP                                                     | Drain pilot, check waiting count and connections, restore headroom. Isolated pool exhaustion drill required                                                                              | At risk                                                        |
| Redis unavailable / slow                                                     | 503 at admission, provider failure or denial later. Late command completion possible                                            | Observe error and ready events, latency and rejection. Wait for healthy commands, revalidate SQL and replay state. Test disconnect and 1.6 s pause                                       | Browser limiter skips errors. Other Redis features can degrade |
| Redis restart, eviction or stale failover                                    | Missing record denies access, missing budgets lose pressure history. Stale replay state is unsafe                               | Fence old writers, keep pilot off, check persistence and evictions. Revoke affected SQL families and prevent reuse of stale artifacts before fresh login. Rehearse restart and failover  | Shared jobs and realtime may degrade                           |
| CIMD unavailable / DNS / TLS / vendor timeout                                | New resolution fails with provider error, no fallback trust. Existing authorized bearer can continue without refetch            | Review bounded reason and age. Restore verified DNS/TLS and retry a fresh flow after 2.5–3 s budget. Simulate timeout, mixed answers, bad TLS and outage                                 | Generally available                                            |
| Invalid metadata or digest change                                            | Reject, suspend known client, close grants and audit together. Failed suspension transaction requires investigation             | Alert immediately, disable affected policy if necessary, inspect audit then use approved retirement path. Test drift, denial and no revival                                              | Available                                                      |
| Audit or activity write fails                                                | 5xx, withheld result. Approval or revocation rolls back. On revoke the Redis grant is removed if reachable                      | Restore writes, inspect durable state, retry revoke and verify subsequent refresh and access denial. If both stores fail, keep pilot disabled until reconciled. Test withheld privileges | Writes requiring same audit may fail                           |
| Cancel, timeout, replica loss or expired lease                               | Closed socket, 504 or provider timeout. Completion can be uncertain                                                             | Abort SDK and reader, release slots and leases. Wait 15 s for tool leases, 5 s for CIMD. Check late-owner rejection, follow-up call and drain/restart                                    | Other replicas can serve                                       |
| Concurrent suspension or revocation                                          | In-flight authorized work may finish. Later attempts lose eligibility or return invalid_grant / 401                             | Verify committed status, actor and single transition. No automatic retry. Race approval, refresh and calls against policy changes                                                        | Available                                                      |
| Partial deploy, mixed versions or mismatched domain, secrets, flags or proxy | Divergent discovery, invalid consent, intermittent denial or inconsistent quotas. Older replicas may enforce weaker protections | Drain divergent replicas before enabling, compare build and nonsecret configuration plus secret version. Check discovery and fresh flow per replica. Rehearse mixed rollout offline      | Keep portal on healthy build                                   |

## Observability and operational ownership

Use existing Nest/Pino JSON and the trusted request ID for log correlation. Keep IDs out of metric dimensions. Requests rejected at ingress may precede request-scoped logging. Do not export tokens, codes, cookies, verifiers, tickets, metadata, raw paths, query strings, arbitrary identifiers, personal data or exception payloads. The log policy redacts complete request headers and response headers across pilot-enabled processes. Check ingress and collection systems separately. Keep audit data accessible only to authorized users. No external instrumentation was provisioned.

| Signal                                                                                        | Type and safe labels                                         | Provisional threshold and severity                                                       | Owner and action                                                        |
| --------------------------------------------------------------------------------------------- | ------------------------------------------------------------ | ---------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| `mcp_request`                                                                                 | Count and time by operation and status, 499 for client close | 5xx >1% over 5 min with ≥100 requests or p95 over budget for 10 min, high                | API operations, inspect dependency latency and drain pilot              |
| `mcp_call`                                                                                    | Count by bounded app, operation and outcome                  | >5% limited for 10 min, medium. Any unexplained sustained failure, high                  | Backend, compare traffic, skew and lease occupancy                      |
| `mcp_overload`, `mcp_admission_unavailable`, `mcp_lease_release_failed`                       | Event count by operation where available                     | Repeated admission faults for 1 min, high. Repeated release errors, medium               | Operations, inspect active slots, Redis time and TTLs                   |
| `oauth_redis_error`, `oauth_redis_ready`                                                      | State transitions                                            | Unrecovered after 30 s, high                                                             | Operations, verify primary and replay consistency                       |
| `oauth_server_error`, `mcp_request_failed`, `mcp_activity_failed`                             | Error counts, operation/status if known                      | Any lost audit write, high                                                               | Backend/security, investigate and reconcile before retry                |
| `oauth_consent`, `oauth_grant_denied`, `oauth_authorization_denied`                           | Decision and bounded app when known                          | Denials >3× normal with ≥20 in 5 min, medium                                             | Security, check issuer, client negotiation and replay                   |
| `cimd_resolved`, `cimd_resolution_failed`                                                     | Cache result, bounded reason, app and latency                | Any digest change, high. Repeated timeouts, medium                                       | Security, examine approved projection and suspension                    |
| Durable registration, disconnect and policy events                                            | Restricted audit counts by action                            | Unexpected transition or discrepancy, high                                               | Director and security, verify actor, revision and grant closure         |
| Proposed pool wait, Redis latency/evictions, event-loop delay, RSS, portal p95, retention lag | Histograms, gauges and counters per component                | Any eviction, high. Waiters >10 s, p95 above target or daily job >24 h late, investigate | Operations, examine resource headroom, reduce load and confirm recovery |

Display traffic and failures, latency, saturation and audit health together. The existing `/api/health` check reports PostgreSQL state and does not prove Redis readiness. Check dependencies through operator-only probes plus synthetic discovery and expected bearer challenge on each replica. A disabled pilot must leave portal health independent. Prefer these checks before considering tracing.

## Official sources and client decisions

Verified 15 December 2026. The current [MCP authorization revision](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization), [client registration](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization/client-registration), [security considerations](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization/security-considerations), [Streamable HTTP](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http) and [security guidance](https://modelcontextprotocol.io/docs/2026-07-28/tutorials/security/security_best_practices) govern this review.

- **Protocol requirements.** Enforce invalid Origin rejection, bearer validation and intended audience. Support protected resource and issuer metadata, PKCE and resource binding. Clients send resource in authorization and token requests. Test version and method/name consistency for the negotiated revision, including mismatch error -32020. Keep backward-compatible SDK paths under regression. Never forward bearer credentials into another service.
- **Standards.** [OAuth 2.1 draft 18](https://datatracker.ietf.org/doc/draft-ietf-oauth-v2-1/18/) and [CIMD draft 03](https://datatracker.ietf.org/doc/draft-ietf-oauth-client-id-metadata-document/03/) remain drafts. Use RFCs [6750](https://www.rfc-editor.org/rfc/rfc6750) for bearer, [7009](https://www.rfc-editor.org/rfc/rfc7009) for revocation, [7636](https://www.rfc-editor.org/rfc/rfc7636) for PKCE, [8252](https://www.rfc-editor.org/rfc/rfc8252) for native apps, [8414](https://www.rfc-editor.org/rfc/rfc8414) for server metadata, [8707](https://www.rfc-editor.org/rfc/rfc8707) for resources, [9207](https://www.rfc-editor.org/rfc/rfc9207) for issuer responses, [9700](https://www.rfc-editor.org/rfc/rfc9700) for security BCP and [9728](https://www.rfc-editor.org/rfc/rfc9728) for protected resources.
- **Recommendations and local policy.** Prefer configured identity where available and CIMD where supported. DCR is [deprecated](https://modelcontextprotocol.io/specification/2026-07-28/deprecated). Earliest eligibility for removal is distinct from a scheduled removal. DCR and registration management remain disabled by ADR 3. The public-only profile, pins, time budgets, disabled native paths and one scope are CpsDesk decisions.
- **Runtime.** [oidc-provider 9.16.1 defaults](https://github.com/panva/node-oidc-provider/blob/v9.16.1/lib/helpers/defaults.js#L415-L423), [fetch deadline](https://github.com/panva/node-oidc-provider/blob/v9.16.1/lib/helpers/fetch_request.js#L225), [parallel family callbacks](https://github.com/panva/node-oidc-provider/blob/v9.16.1/lib/helpers/revoke.js#L17-L29), [MCP server](https://registry.npmjs.org/@modelcontextprotocol%2fserver/2.5.0) and [client](https://registry.npmjs.org/@modelcontextprotocol%2fclient/2.5.0) 2.5.0. Installed Fastify 5.12.8, rate-limit 11.3.0, ioredis 6.0.0 and pg 8.23.1. Review changes to these semantics before upgrades.
- **Operations.** Redis [scripts](https://redis.io/docs/latest/develop/programmability/eval-intro/), [locks](https://redis.io/docs/latest/develop/clients/patterns/distributed-locks/), [replication](https://redis.io/docs/latest/operate/oss_and_stack/management/replication/), [eviction](https://redis.io/docs/latest/develop/reference/eviction/) and [latency](https://redis.io/docs/latest/operate/oss_and_stack/management/optimization/latency/). PostgreSQL 17 [RLS](https://www.postgresql.org/docs/17/ddl-rowsecurity.html) and [locking](https://www.postgresql.org/docs/17/explicit-locking.html). OWASP [API Security 2023](https://owasp.org/API-Security/editions/2023/en/0x11-t10/), [logging](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html) and [SSRF](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html).

| Client                                                                                       | Implementation and evidence                                                                                                                                                                                 | Separate acceptance gate                                                                                                                                                                                |
| -------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [ChatGPT](https://developers.openai.com/plugins/build/auth)                                  | Static and approved [document](https://chatgpt.com/oauth/client.json). Exact `https://chatgpt.com/connector_platform_oauth_redirect`. Singular method prefers private_key_jwt, supported list includes none | Verify actual public negotiation, resource, exact iss on approval and redirected denial, refresh and disconnect. No verified numeric initial deadline                                                   |
| [Hosted Claude](https://claude.com/docs/connectors/building/authentication#endpoint-latency) | Static and approved [document](https://claude.ai/oauth/mcp-oauth-client-metadata). Exact `https://claude.ai/api/mcp/auth_callback`. Advertise CIMD plus none when enabled                                   | Verify 401 discovery, no DCR fallback, hosted callback, refresh and revocation. Published initial OAuth endpoint budget 10 s and refresh 30 s. Human consent time is separate. Exclude native callbacks |
| [Gemini](https://gemini.google/overview/apps/)                                               | Candidate. [CLI behavior](https://github.com/google-gemini/gemini-cli/tree/v0.73.0) does not establish consumer support                                                                                     | Identify edition, configured identity or CIMD, callback, S256, resource and refresh without DCR                                                                                                         |
| [Grok](https://docs.grok.com/grok/connectors)                                                | Candidate. Connector URL support alone is insufficient                                                                                                                                                      | Obtain authoritative callback ownership, public authentication, registration and token behavior                                                                                                         |
| [Meta Muse](https://muse.ai/blog/poppy-personal-agent-protocol)                              | Candidate. [Poppy protocol](https://personalagentprotocol.org/docs/1.0/spec) describes signed client authentication and different resource semantics                                                        | Establish exact product and standard MCP support. Any signed-client bridge or new profile needs a separate design and approval                                                                          |

No vendor sign-in or external performance test was performed.

## Performance evidence and acceptance budgets

Historical portal medians were 19.6 → 20.8 ms in [progress](../MCP-PROGRESS.md) and 5.3 → 9.1 ms in the merge CI sample. Those compare 15 injected requests in a separate app before and during paired calls (`apps/api/test/api/isolation/mcp/activity.ts:34–57`). They have different measurement boundaries from the following exercise.

**Local measurement.** Each run used fresh PostgreSQL 17 and Redis 8 Testcontainers, one Node process with two HTTP API replicas, TLS loopback, static grants for the same staff member, one portal warmup and 30 baseline reads. Each of 30 mixed rounds awaited one HTTPS portal read on the first replica and one whoami on each replica. The next tool attempt had to return 429 and the next portal read 200. Results include SDK, storage and proxy costs. No unexpected request failures. Latencies below are p50 / p95 / p99 in milliseconds by nearest rank.

| Run                 | Portal alone, n=30   | Portal mixed, n=30     | Tools, n=60            | Mixed requests/s | Event-loop p99 / RSS change |
| ------------------- | -------------------- | ---------------------- | ---------------------- | ---------------- | --------------------------- |
| Initial development | 6.76 / 9.78 / 13.86  | 11.82 / 20.07 / 70.83  | 22.82 / 55.75 / 90.41  | 103              | 32 ms / +9 MiB              |
| Final 1             | 9.22 / 15.15 / 15.58 | 13.22 / 24.97 / 231.88 | 24.01 / 65.24 / 251.19 | 85               | 43 ms / +13 MiB             |
| Final 2             | 6.71 / 14.75 / 19.82 | 12.69 / 23.16 / 76.10  | 24.06 / 63.56 / 91.95  | 93               | 30 ms / +12 MiB             |

Portal p95 increased by 9.82 and 8.41 ms in the final runs. The p99 here is the sample maximum. A single long observation materially affects it. This burst consumes per-minute quotas in seconds. Neither its throughput nor its RSS change predicts steady-state capacity or demonstrates a memory leak.

**Provisional isolated-environment targets.** Validate over at least three alternating runs with at least 1,000 observations per measured class for tail estimates. Ramp from 1 tool/s per app to 4/s per agency spread across both apps, ≥8 active users and enough grants to respect sustained limits. Keep ordinary portal traffic at a representative baseline. Run 30 minutes, then a 60-minute soak. Measure separate bursts up to and beyond slot limits. Stop on cross-tenant disclosure, missing audit, unexpected successful authorization or sustained portal degradation.

| Class                                  | p50 / p95 / p99 target in ms         | Rationale                                                                             |
| -------------------------------------- | ------------------------------------ | ------------------------------------------------------------------------------------- |
| Portal read                            | 25 / 75 / 200                        | Alert if mixed p95 rises by more than the larger of 10 ms or 20% over paired baseline |
| Discovery                              | 50 / 150 / 400                       | No provider generation or remote fetch                                                |
| Warm authorization, user time excluded | 200 / 750 / 1500                     | Allow provider setup and tenant checks                                                |
| CIMD resolution cold / warm            | 700 / 1800 / 2300 and 50 / 200 / 500 | Leave transport margin inside provider deadline                                       |
| Token exchange, refresh or revoke      | 200 / 750 / 2000                     | Allow serialized SQL and Redis work within vendor deadlines                           |
| MCP initialization or call             | 75 / 250 / 750                       | Include live validation and mandatory activity work                                   |

Propose <0.5% unexpected errors at normal load, zero security or audit violations, <1% unexpected throttling at normal load, ≥99% portal success and recovery within 30 s of healthy storage where state is trustworthy. Require p95 Redis operation ≤10 ms, p99 ≤50 ms, p95 pool usage ≤8 of 10 per instance, no sustained queue of waiting clients, event-loop delay p99 <50 ms and RSS below 70% of assigned memory without upward post-warmup trend. No new queue. Validate actual traffic distribution with the owner. If the p99 outlier repeats, trace pool wait, SQL locks and runtime pauses first.

**Remaining measurements.** Count SQL round trips per route including tenant lookup, policy, grant, last-use and activity transactions. Count Redis script, hash, revocation and transaction calls separately from wire trips. A call adds one ingress script, one acquisition and a pipelined lease release alongside artifact checks. Compare warm/cold RSA setup, pooled inbound connections, direct fresh CIMD TLS, synthetic DNS latency, snapshot hit rate and audit time with safe aggregate instrumentation. Keep audit on in every run. Investigate registration row contention before changing update frequency. Vitest, the local proxy, Playwright, Node timing and existing containers suffice for current tests. Use separate processes for resource and termination drills.

## Implementation map and review milestones

Paths are relative to `apps/api/src` unless specified. Existing controllers depend on services, services on injected repositories or provider collaborators. SQL stays in repositories and the database package. The app composition root attaches the limiter using the pilot Redis client. Operation metadata and shared transaction limits have no back-reference to controllers. No new browser or shared contract fields.

| Baseline file and raw lines                                                                                          | Responsibility and change                                                                                                                                               | Dependencies and verification                                                                                   | Priority                     |
| -------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- | ---------------------------- |
| `modules/oauth/oauth.controller.ts` 50, `app.ts`                                                                     | Remove route-local quota duplication. Add `modules/oauth/traffic.ts` and `modules/mcp/limits/ingress.ts` for registered classes, limits, slots and response completion  | Nest route config, Fastify, OAuthRedis, ingress and operations tests                                            | Required before Phase 6      |
| `modules/mcp/limits/call-budget.ts` 52 and `transport/call.service.ts` 71 under MCP                                  | Keep atomic quotas in limits. Return typed permits and validate classification in transport. Preserve SDK as protocol authority                                         | Redis, Zod, activity and transport tests                                                                        | Required before Phase 6      |
| `modules/mcp/transport/streamable-http.ts` 59                                                                        | Keep remaining-time accounting in dispatch and reader cleanup in `response-body.ts`                                                                                     | AbortSignal, response and timeout tests                                                                         | Required before Phase 6      |
| `modules/oauth/provider/redis-adapter.ts` 81 and `provider-config.ts`                                                | Validate adapter fields, keep ownership check in provider policy, serialize overlapping family callbacks in `grant-bindings.ts`                                         | Provider and audited grant repository, replay and revoke tests                                                  | Required before Phase 6      |
| `modules/oauth/cimd/cimd.service.ts` 103                                                                             | Keep trust projection, network and lease separate. Add safe cache results and deadline checks                                                                           | Existing document, transport and revalidation tests                                                             | Required before Phase 6      |
| `modules/connected-apps/grants/grants.repository.ts` 241 and `modules/oauth/registrations/clients.repository.ts` 167 | Shared limits in new `modules/oauth/pilot-tenant.repository.ts` over optional transaction-local settings in `packages/db/src/client.ts`. Retain transactional ownership | Existing DB, staff, policy, Director, activity and registration repositories. Test reuse, RLS and lock recovery | Required before Phase 6      |
| Existing grant listing and registration last-use                                                                     | If measured hot, extract read-only listing into `connected-apps/grants/grant-list.repository.ts` or study safe write coalescing separately                              | Preserve pagination, status and revocation race tests                                                           | Optional future optimization |

No reviewed feature source exceeded the 300-line limit. No direct import cycle was identified in the reviewed feature graph. Preserve strict TS, Nest injection, repository access, typed validation and existing permissions. No unrelated frontend redesign, new lint suppression or platform cleanup.

| Milestone                                            | Evidence, work and exit criterion                                                                                                                                     | Dependency and complexity        | Rollback                                                  |
| ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- | --------------------------------------------------------- |
| 5A mandatory                                         | Verify merges and baseline, map flows and capture gaps. Clean baseline and 171 passes                                                                                 | Main, Docker, low                | Read-only review                                          |
| 5B mandatory                                         | Shared IP coupling and large requests. Apply route and tool controls. Verify tenant/user isolation, 413, 429 and portal independence                                  | A, Redis, medium                 | Disable pilot before withdrawing controls                 |
| 5C mandatory                                         | Stalled waits and failed revoke. Add time bounds, cancellation, pre-revocation audit and retry. Require denied family, recovery and clean tenant reuse                | B, SQL, provider, high           | Drain and reconcile first. Keep fixed revocation behavior |
| 5D mandatory                                         | Limited event coverage. Add bounded outcomes and redaction. Require no canaries or unaudited identity                                                                 | B/C, logger, medium              | Keep redaction and mandatory audit                        |
| 5E mandatory local, extended tests before production | Measure mixed traffic using opt-in fixture. Require successful calls, expected quota denial and continued portal use. Repeat larger workload before capacity sign-off | B–D, local containers, medium    | Stop isolated driver                                      |
| 5F conditional, folded into B–D                      | Consolidate duplicated policies, typed adapter fields and concurrent revoke work. Require focused lint, types and regression checks                                   | Existing feature boundaries, low | Revert isolated refactors only if guarantees remain       |
| 5G mandatory                                         | Full relevant checks and recovery instructions. Require owner review of remaining gates                                                                               | All above, medium                | No release action authorized                              |

## Verification matrix and local result

Use pinned dependencies, OpenSSL, Docker and loopback-only fixtures. Apply existing migrations only to fresh disposable databases. Never point the seed or fault helpers at a shared deployment.

| ID and status                 | Scenario and prerequisite                                                                                                                                    | Expected result                                                                                                                               |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| U1 existing and extended      | `apps/api/test/unit/mcp*`, config, hosted metadata, redaction, ingress, response readers                                                                     | Reject invalid configuration, cap and release slots once, no credential canaries, cancel oversized or interrupted streams                     |
| I1 existing                   | `apps/api/test/api/isolation/mcp*.test.ts`, two API instances sharing data, static and mock CIMD                                                             | Exact issuer, S256, redirects, identity split, consent replay, wrong agency, rotation, policy reduction, suspension and recovery all enforced |
| I2 new                        | `mcp-operations.test.ts`, real Redis and PostgreSQL, synthetic address and grant groups                                                                      | 403/405 distinction, 413 body limit, shared /64, independent agency, staff and portal limits, revocation remains available                    |
| R1 new                        | Same suite and `mcp-cimd.test.ts`, held lock, withheld audit privilege, Redis pause, lease replacement                                                       | No identity before audit, retry both token types, wrong-client no-op, one concurrent operation, recover after timeout, reject stale owners    |
| R2 existing and extended      | `mcp/resilience.ts`, `mcp/transport.ts`, DB RLS and role tests                                                                                               | Redis denial, 504, cancellation, lease recovery, no cross-tenant reads, clean connection after commit and rollback                            |
| B1 existing                   | Chromium consent, six locales and en/ar phones, axe checks. Connected Apps mock journeys with seeded portal                                                  | Exact callback and iss, signed-out and signed-in CSP, decision, no overflow or tested WCAG violations, RTL and Director controls              |
| P1 new                        | `mcp-capacity.test.ts`, explicit local opt-in                                                                                                                | 60 successful calls, 429, continued portal availability, report distributions                                                                 |
| P2 required before production | Separate API processes, representative portal mix, concurrent agencies and users, NAT bursts, OAuth repeats, cold/warm synthetic metadata and sustained load | Meet provisional targets after tuning. No spillover between agency budgets, uncontrolled retries or persistent resource growth                |
| R3 required before production | Disposable primary interruption, pool saturation, process termination, ambiguous commit, replay-state loss, mixed configuration and restoration              | Fail closed, no stale authorization or lost audit, bounded recovery or pilot held off for reconciliation                                      |

Local checks passed for workspace build, typecheck, lint and Knip (existing CSS configuration hint). API unit, MCP isolation, auth and hardening selection passed 569 tests with one opt-in test skipped and then passed separately. DB passed 77 tests and web passed 412. The first concurrent run hit Docker port collisions. A one-worker rerun passed. Connected Apps passed 40 Playwright cases including setup with a newly seeded database and mocked management data. The standard consent command encountered Chromium proxy errors. All eight consent tests passed using a temporary Playwright network adapter for the test page, real local HTTPS for the agency and the fixture's synthetic callback response. This adapter is outside the patch. Repeat the standard suite in an environment with working local hostname mapping. No fresh CI, CodeQL, image scan or full unrelated API suite is claimed.

```sh
pnpm build
pnpm typecheck
pnpm lint
pnpm format:check
pnpm knip
pnpm --filter @cpsdesk/db exec vitest run --maxWorkers=2
pnpm --filter @cpsdesk/api exec vitest run test/unit test/api/isolation/mcp test/api/auth/auth.test.ts test/api/platform/hardening.test.ts --maxWorkers=1
pnpm --filter @cpsdesk/web exec vitest run --maxWorkers=2
MCP_LOCAL_CAPACITY=1 pnpm --filter @cpsdesk/api exec vitest run test/api/isolation/mcp-capacity.test.ts --silent=false
pnpm --filter @cpsdesk/api test:consent
# Only with the disposable e2e database and dependencies configured
pnpm --filter @cpsdesk/web exec playwright test e2e/connected-apps --workers=1
```

## Configuration, rollback and owner checklist

No runtime configuration changes. The capacity selector is read by Vitest only. Existing environment options are read on startup. Restart consistently after a change.

| Setting                                                        | Default and validation                                                                                        | Operational effect and reversal                                                                                                                                   |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `MCP_PILOT`                                                    | Off unless true. Requires Redis URL and trimmed cookie secret of at least 32 characters                       | Disable across replicas and verify protocol routes absent. Preserve history and portal access. Re-enable only after checks                                        |
| `MCP_AGENCIES`                                                 | Unset selects demo. Explicit lowercase list, ≤100, excludes demo and incompatible with demo switching         | Restrict to approved hosts. Restore reviewed list. Unsetting can expose demo, so use pilot off for containment                                                    |
| `MCP_OAUTH_CIMD`                                               | Off unless enabled with the pilot                                                                             | Static-only mode retains static identities. Off denies URL-client use while preserving registrations. Re-enable only after checking existing approvals and status |
| `MCP_COOKIE_SECRET`, `BASE_DOMAIN`, `TRUST_PROXY`, `REDIS_URL` | Consistent secret version, canonical domain, trusted edge and shared store required for the intended topology | Drain mismatched replicas. Restore reviewed values. Restart pending interactions after a secret change. Never restore stale replay state                          |

**Rollback order.** Stop new pilot traffic and drain in-flight work. Keep the portal on a healthy version. For an app incident use Director policy and audited disconnection, verify calls and refresh fail on every replica. Suspension and retirement are terminal. Preserve history and obtain separate authorization for any replacement and fresh consent. Turning a flag off does not revoke persistent grants. For a provider outage use static-only mode only when independently approved. For overload disable the pilot consistently. Recover storage, reconcile unknown writes and verify discovery, challenge, portal, revocation and audit before restoration. Avoid mixed candidates. Rolling back the code can reintroduce revocation, Origin, resource and logging gaps. Keep the pilot disabled if reverting to an older build. No SQL downgrade or Redis flush.

**Definition of done and approvals**

- [x] Local code and focused tests preserve tenant isolation, exact trust, one scope and tool, immutable consent, live permissions, revocation and mandatory activity. No new dependency, public registration, write tool, migration, infrastructure or platform cleanup.
- [x] Review actual diffs, isolated operational evidence and unresolved risks. Document the user-owned PR and rollback path.
- [ ] Before Phase 6, backend and security reviewers confirm the ordering and retry policy. Owner accepts provisional thresholds, synthetic coverage and unchanged lifetime policy. Re-run standard consent and candidate CI, inspect redaction and verify the isolated proxy, hostname, TLS and safe test tenants. Obtain explicit approval for the two named hosted clients.
- [ ] Before Phase 7, record Phase 6 results per host, satisfy P2/R3 and retention checks, confirm secrets, egress, recovery, alert ownership and per-agency rollout or stop conditions. Require a separate owner go/no-go. No additional client or trust expansion is implied.

## Review methods

Read the root instructions, README, progress, engineering handbook and standards for architecture, clean code, SOLID, structure, naming, backend, frontend, database, security, testing, refactoring and review, plus the three decisions and CI workflows. Applied the following discovered skills for the review and verification.

- Cloud — senior-architect, senior-backend, senior-security, senior-fullstack, mcp-builder, clean-code, brainstorming, webapp-testing, web-performance-optimization, senior-frontend and accessibility-review. Cloud environment runtime guidance informed local execution.
- Repository architecture — cpsdesk-engineering-standards, cpsdesk-architecture-boundaries, cpsdesk-clean-code, cpsdesk-solid, cpsdesk-project-structure, cpsdesk-refactoring, cpsdesk-typescript-standards, cpsdesk-technical-debt, cpsdesk-documentation, senior-architect, code-reviewer and tech-debt-tracker.
- Repository backend — senior-backend, cpsdesk-database, database-designer, migration-architect, cpsdesk-api-contracts, cpsdesk-error-handling, cpsdesk-background-jobs and cpsdesk-performance.
- Repository security — senior-security, senior-secops, cpsdesk-tenant-isolation, cpsdesk-permissions and mcp-builder.
- Repository verification — senior-qa, senior-devops, cpsdesk-testing, cpsdesk-code-review, cpsdesk-release, tdd-guide, pw-review, senior-frontend, a11y-audit and cpsdesk-i18n. Of 38 repository skill files read, cpsdesk-design-system, cpsdesk-file-security and cpsdesk-legacy-parity required no additional work.
