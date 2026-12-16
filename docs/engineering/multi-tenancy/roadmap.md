# Agency subdomains: target and roadmap

Based on the [assessment](assessment.md) of 16 December 2026. Stages 1 to 4 are merged and deployed. Each infrastructure stage needs the owner's written approval.

**Changed by the owner on 16 December 2026:** each new agency gets its own server and domain, so the wildcard in stages 5 and 7 isn't planned, and `cpsdesk.com` replaces the earlier domain. The shared-platform design below is kept in case it is needed again, with `example.com` as the domain. What is live is in [infrastructure](infrastructure.md#1-live-addresses).

Current state: [readiness](readiness.md). Guides: [DNS, certificates and routing](infrastructure.md), [portal move](portal-move.md), [monitoring](monitoring.md), [security and isolation](security.md).

## Decisions by the owner, 16 December 2026

- **Both models.** One shared platform for many agencies, and the same code on a server of its own for a company that needs one. Only `BASE_DOMAIN` and the environment differ.
- **DNS moves to Cloudflare**, on the free plan.
- **Nobody uses the old portal address**, and production holds no real agency, so the move needs no long forwarding period.
- Still open: how long archived data is kept, and where off-server backups go.

## Target

```mermaid
flowchart TD
  V[Visitor] --> D[DNS: explicit records and *.example.com]
  D --> T[Traefik, wildcard certificate]
  T -->|explicit hosts, highest priority| I[demo, coolify, files, demo-files]
  T -->|any other label, /api| A[Shared production API]
  T -->|any other label| W[Shared production web]
  A --> G{Active agency for this host?}
  G -->|no| N[404]
  G -->|yes| P[(PostgreSQL, RLS by agency)]
  A --> R[(Redis, keys by agency)]
  A --> S[(File store, agencies/id/)]
  I --> X[(Demo's own database, Redis, files)]
```

- New agencies need a database row and nothing else. No DNS record, deployment or certificate.
- `auth.example.com` reaches the shared API through the wildcard route, for the Google callback only. It is never an agency.
- The apex isn't covered by a wildcard record or by `*.example.com` in a certificate.
- The wildcard also covers unused names, so `status` or `admin` would show the same "unknown agency" page until they get their own service.

## Design choices

| Topic                | Choice                                                                                                             | Reason                                                                                                                                                                 |
| -------------------- | ------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| DNS                  | Move the zone to Cloudflare Free, records **DNS only** at first                                                    | Coolify documents a Cloudflare token limited to one zone's DNS. Hostinger is a documented alternative that avoids the move, but its token scope must be checked first  |
| Cloudflare proxy     | Turn on later as its own step, with Full (Strict)                                                                  | It changes client addresses (gap 10). Free allows 100 MB uploads, above our 50 MB limit. Live streams send a ping every 25 seconds, under the documented proxy timeout |
| Certificate          | Add a second resolver with the DNS challenge for `*.example.com`. Keep the HTTP resolver                           | Existing sites keep renewing as they do now, and rollback is removing one route                                                                                        |
| Routing              | Manual labels on the two production apps: API 20, web 10. Existing hosts keep their default, which is higher       | Removes the demo capture risk, [rehearsed locally](infrastructure.md#3-wildcard-routes). Coolify stops repairing manual labels, so they are kept in the repository     |
| Reserved names       | One policy in the code, called by create and rename                                                                | `portal` and `demo` already exist and must keep working                                                                                                                |
| Platform data        | Name history in a separate `platform` schema that the API's role can't read                                        | Keeps platform power out of the agency API, and prepares for the dashboard                                                                                             |
| Repeating a creation | The subdomain and the Director's email identify the request. No table of runs                                      | Every step can be repeated, and Tracking already records what happened                                                                                                 |
| Old links            | The old label maps to its one agency through name history. The web app then moves to the same path on the new host | Keeps the path and the `#token` part of invitation links. No guessing, because the mapping is an explicit row                                                          |

A server per company stays available for a customer who needs it. It isolates faults better, but costs a server and a deployment each, so it is the exception.

## Stages

Each is a separate branch or commit set with its own tests. Stages 1 to 4 are code only and touch no live system.

| Stage                      | Work                                                                                                                                                         | Done when                                                                                                  | Needs                   |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------- | ----------------------- |
| 1. Names (built)           | Reserved list, label rules (3 to 63 characters, no `xn--`, no lookalikes of CpsDesk), name history                                                           | Reserved, malformed, duplicate and retired names are refused. `portal` and `demo` still resolve            | Go-ahead                |
| 2. Provisioning (built)    | Port the create command. Idempotent by subdomain and Director. Agency, defaults, Director, invitation, audit event, address check. Resume after failure      | Running it twice gives one agency. A mail failure can be resumed                                           | Stage 1                 |
| 3. Lifecycle (built)       | Suspend, reactivate, rename, archive. Workers and live streams respect status. Deletion stays a written policy until approved                                | Two-agency tests for each state, no mail or stream for a suspended agency                                  | Stage 2, policy answers |
| 4. Hardening (built)       | Named trusted proxies, readiness check, HSTS, Google cookie prefix. Keeping the owner's database URL out of the API container is an operator step in stage 6 | Isolation and hardening suites pass                                                                        | Go-ahead                |
| 5. Wildcard, proven safely | DNS move, DNS-challenge resolver, wildcard route and priorities. Synthetic `agency1` and `agency2` on an isolated stack                                      | Both work on valid TLS. `demo`, `coolify` and `files` still reach their own service. Unknown names get 404 | Approval and access     |
| 6. Production release      | Off-server backup, restore test, then production to current `main`                                                                                           | Restore proven, `/api/agency` healthy, all migrations applied                                              | Separate approval       |
| 7. Production wildcard     | Apply stage 5's configuration to production                                                                                                                  | First real agency created with the command alone                                                           | Separate approval       |
| 8. Portal move             | Give the current agency its new name, keep the old address forwarding, watch, then retire                                                                    | Criteria below                                                                                             | Separate approval       |
| 9. Monitoring              | Five dashboard groups, agency selector, notifications paused                                                                                                 | Panels show real data within the free allowance                                                            | Grafana access          |

The demo stack has one agency and refuses a reset when others exist. Stage 5 therefore uses a small separate stack on the same server, not the demo database, if memory allows.

Security checks, tests and guides ship within the stage that needs them. The dashboard's boundaries (separate administrators, billing, limits, support access, MCP eligibility) are written up [below](#management-dashboard-boundaries) and not built. MCP stays at `whoami`, with its current agencies.

## Management dashboard boundaries

Prepared, not built. It has no address yet.

- **Own application, own sign-in.** Platform administrators are not rows in `users`, and no agency role, the Director included, grants platform access. Multi-factor sign-in is required.
- **Own database role** with access to the `platform` schema, agency status and names. It doesn't read agency content.
- **Same services.** It calls `openAgency`, `moveAgency` and `changeAgencyStatus`, the code behind the commands, so the rules exist once.
- **Support access** to an agency is time-limited, approved by its Director and recorded in that agency's Tracking.
- **Billing, limits and MCP eligibility** are platform data, kept out of agency tables.

## Moving off the old portal address

[Closed](portal-move.md) on 16 December 2026. What changes for users when a host changes:

- Everyone signs in again, because the session cookie belongs to one host.
- Browser notifications must be turned on again on the new address.
- Theme, language and unsent form drafts stay behind in the old address's browser storage. People should save drafts first.
- Public inquiry, booking, invitation and reset links keep working while the old address forwards.

No Google or MCP connection was found on production that would need moving.

**Rollback:** name the agency `portal` again and reverse the mapping. No data moves, since every row and file is keyed by agency id. The old route, certificate and DNS record stay until retirement.

**Retire when** the new address has been verified, the proxy log shows no visitors on the old one for 7 days, and the owner approves. The name is then never reissued.

## Acceptance checklist

- [x] Direction and decisions confirmed by the owner
- [x] Reserved, malformed, lookalike and retired names refused in tests
- [x] Provisioning idempotent and resumable in tests
- [ ] Suspended agency gets no access, mail, push or live events
- [x] Cross-agency suites pass for sessions, files, jobs and links
- [ ] Wildcard certificate issued and a renewal rehearsed against the staging authority
- [ ] Demo, Coolify and file hosts unaffected by the wildcard
- [ ] Off-server backup restored successfully
- [ ] Journeys pass in all six languages on two synthetic agencies
- [ ] Portal move rehearsed, with rollback
- [ ] Guides for DNS, proxy, certificates, monitoring and migration reviewed
- [x] Final PDF and [readiness review](readiness.md) delivered

## Sources

[Coolify wildcard certificates](https://coolify.io/docs/core/networking/proxy/traefik/wildcard-certs), [Coolify DNS challenge](https://coolify.io/docs/core/networking/proxy/traefik/dns-challenge), [Traefik rule priority](https://doc.traefik.io/traefik/reference/routing-configuration/http/routing/rules-and-priority/), [Cloudflare Universal SSL limits](https://developers.cloudflare.com/ssl/edge-certificates/universal-ssl/limitations), [Cloudflare connection limits](https://developers.cloudflare.com/fundamentals/reference/connection-limits/), [Cloudflare upload limits](https://developers.cloudflare.com/support/troubleshooting/http-status-codes/4xx-client-error/error-413).
