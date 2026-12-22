# Resolve menu permissions once per request

**Status** Merged in [PR #61](https://github.com/wheelpros/CpsDesk-platform/pull/61) at `e57c9a8`. The timings below cover an intermediate implementation. See [workflow ownership](../workflow-ownership.md) for exceptions.

## Context

Each open portal refreshes the session and menu counts every minute and on window focus. Previously, the four badge sources independently read the same staff role and personal overrides during a single `GET /api/shell/counts`. A server cache shared between requests would complicate revocation and isolation across agencies.

## Decision

[ShellService](../../../apps/api/src/modules/shell/shell.service.ts) asks the existing permission service for the current staff grants once. It passes the resulting read-only set, the authenticated person and the host agency together to all four sources. Each feature still decides who may see its count. The [private chat decision](0007-private-client-chats.md) extends Messages to joined client members. Notifications opens to every client member for the notices addressed to them. Reports still counts waiting work even when the page permission is off. The sources keep their own tenant transactions.

Discard the set when the request ends. This makes the badges agree about grants within one refresh. A change committed during the request takes effect on the next request. A failed lookup fails the refresh, so a later attempt starts from the database again. Ordinary actions still perform their own authorization.

In the [browser session cache](../../../apps/web/src/features/auth/session-cache.ts), keep host branding and sign-in slides across sessions. Clear private query data at sign-in, invitation acceptance, sign-out and detected session expiry. Reset private queries when a refresh discovers a different account, role, ownership or permission set. Mounted queries reload, so a change in access can cost extra reads. Unchanged access keeps the normal freshness window. The API remains authoritative between refreshes.

## Local comparison

The baseline build came from `3c03c0d`. Its API, workspaces under `packages/` and lockfile were unchanged at the branch base `c78fafa`. The measured candidate was `be98016`, which shared the first three lookups. Notifications still performed its own lookup at that revision.

Two compiled Nest applications shared a seeded, disposable PostgreSQL 17 database and a single Node 22 process. Each application signed in once as the synthetic Acme admin. The harness alternated which version ran first in each of 20 pairs of sequential Fastify injections, including the first request. All 40 responses returned HTTP 200 and identical badge data. Median uses the middle pair and p95 uses the 19th sorted observation.

| Per refresh                                              | Baseline | Three badges sharing |
| -------------------------------------------------------- | -------: | -------------------: |
| Application SQL statements                               |       13 |                    9 |
| Database calls including transaction and tenant setup    |       37 |                   27 |
| Permission table reads                                   |        8 |                    4 |
| Median API time                                          | 25.38 ms |             22.24 ms |
| p95 API time                                             | 40.98 ms |             33.87 ms |
| Median Node process CPU time                             | 20.15 ms |             16.93 ms |
| Open connections in the application pool after each read |        4 |                    3 |

The harness counted driver calls without storing SQL arguments. Application statement totals exclude transaction control and tenant setup. Shared process memory ranged from 212.5 to 216.9 MiB, so no per-version memory saving can be inferred. This small sample excludes network transit, rendering, sustained traffic and production data. Notifications began sharing the lookup in `33b2e5b`, after timing. Its regression check verifies a single permission repository lookup for the entire staff request. Final latency and recovery under real saturation remain unmeasured.

## Acceptance and rollback

- [Shell API tests](../../../apps/api/test/api/platform/shell.test.ts) check staff and client visibility, lookup counts, revocation, restoration and isolation between two agencies. [Service tests](../../../apps/api/test/unit/modules/shell/shell-counts.test.ts) check recovery after a lookup failure.
- [Browser cache tests](../../../apps/web/src/app/query-client.test.ts) cover stale responses, expiry, account changes and permission changes. Simulated HTTP 429 and 503 failures must preserve the current session, avoid automatic retries and allow the next read to succeed.
- To restore the earlier API behavior, revert the Notifications change first and then the other three sources together. The web change can be reverted separately. Reverting the web change reintroduces the risk of stale answers after a session change. No schema, flag or deployment configuration changes are needed.
