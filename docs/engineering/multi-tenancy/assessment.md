# Agency subdomains: current state

Read-only audit, 16 December 2026, of `main` at `05426e1`, public DNS and TLS, and the Coolify screens for the proxy, resources, deployments and backups. Nothing was changed. No automated tests were run for this audit. Where it says a test covers something, the test was read. The plan is in [roadmap.md](roadmap.md).

**Since the audit:** gaps 5 to 9, 13 and 14 are fixed and deployed, and gap 10 has the setting it needs. The platform has also left `cpsdesk.co.uk`, so the addresses, DNS and certificates below describe the earlier setup. The live ones are in [infrastructure](infrastructure.md#1-live-addresses). Since 19 December 2026 production deploys automatically from the `production` branch, as described in [releasing](../../../README.md#releasing).

## Summary

The application is already multi-tenant by subdomain. One API and one web build serve any number of agencies, chosen by host name, with forced row-level security underneath. The missing parts are around it: wildcard DNS, a wildcard certificate, wildcard routing, a way to create and manage agencies, reserved names, and safe renaming.

Four facts change the plan:

1. **DNS is at Hostinger, not Cloudflare.** The name servers are `pixel.dns-parking.com` and `byte.dns-parking.com`.
2. **Production is far behind `main`.** It runs `6698a97` (26 November). `main` has 28 more migrations (0032 to 0059). Production must catch up before any subdomain work can reach it.
3. **Production backups exist only on the same server.** Coolify has no off-server storage configured. Losing the server loses the data and its backups.
4. **A default wildcard route could capture demo traffic.** Traefik ranks routes by rule length, and the wildcard rule is longer than a plain `Host` rule for demo. Explicit priorities are required.

## What already works and is kept

| Area                         | Evidence                                                                                                                                                                               |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Agency from host             | `core/tenancy/host.ts` accepts one valid label under `BASE_DOMAIN`. The apex, deeper names and other domains give null. `TenantGuard` runs on every route unless `@NoTenant()`         |
| Unknown or suspended agency  | `agency_by_subdomain()` returns active agencies only. Both cases get the same 404, and the web app shows its "unknown agency" message                                                  |
| No agency from request input | Agency comes from `@CurrentAgency()`. Cross-agency cases live in `apps/api/test/api/isolation/`                                                                                        |
| Database                     | 68 foreign keys to `agencies`, forced RLS, `cps_app` without bypass. `rls.test.ts` fails for a table that skips this. `cps_app` can't create an agency or change a subdomain or status |
| Sessions                     | `__Host-cps_session` in production: Secure, no Domain, host-only. The token is looked up inside the host's agency, so a cookie copied to another agency fails                          |
| Cross-site requests          | `OriginGuard` needs an exact Origin and host match on writes. This matters because sibling subdomains count as the same site, so SameSite alone doesn't separate agencies              |
| CORS                         | None enabled. Web and API share an origin, which is right                                                                                                                              |
| Google sign-in               | Designed for one shared callback on `auth.<domain>`, with state, PKCE, nonce, a one-time handoff and a browser-bound cookie. Off in production and demo today                          |
| Email links                  | Every link uses `webUrlOf()` and `WEB_URL_TEMPLATE`. No `portal.cpsdesk.co.uk` is hardcoded in application code                                                                        |
| Files                        | Keys are `agencies/<id>/...`, downloads are signed for 60 seconds after a permission check                                                                                             |
| Redis and jobs               | Presence, live events and per-person jobs carry the agency id. MCP keys carry the agency                                                                                               |
| Web app                      | Uses relative `/api` and the page's own origin. The same build works on any host                                                                                                       |
| Proxy headers                | A forged `X-Forwarded-Host` sent to production was ignored                                                                                                                             |
| MCP                          | Host-bound issuer and an explicit agency list. Unchanged by this work                                                                                                                  |
| Demo                         | Own database, Redis, files and apps. It shares only the server and the proxy                                                                                                           |

`BASE_DOMAIN` and `WEB_URL_TEMPLATE` from the original subdomain design survive intact. So does an unmerged command that creates an agency and invites its Director, on the local branch `feat/release-tooling` (`681dd91`). It predates later refactors, so it needs porting, not merging.

## Live infrastructure

| Item           | Observed                                                                                                                                                             |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Server         | `179.67.214.38`, one Coolify server for production and demo                                                                                                          |
| Proxy          | Traefik v3.8, one certificate resolver using the HTTP challenge, which can't issue wildcards                                                                         |
| DNS            | Explicit records for `portal`, `demo`, `coolify`, `files` and `demo-files`. No wildcard. `auth`, `status`, `admin` and `api` don't resolve                           |
| Apex and `www` | Served by Hostinger's own hosting (`2.57.91.91`), not this server                                                                                                    |
| Certificates   | One Let's Encrypt certificate per host, expiring 28 February to 2 March 2027                                                                                         |
| Open ports     | None of the ten checked service ports (database, Redis, storage, dashboards) answered from the internet                                                              |
| Deployments    | Production is manual. Demo deploys from `main` automatically                                                                                                         |
| Backups        | Daily at 02:00 UTC, 14 kept, local only. The last ten are all 177.33 KB, which suggests little or no activity. The file store isn't in that schedule                 |
| Mail DNS       | No MX or TXT record at the apex, and no DMARC record                                                                                                                 |
| Alerts         | Coolify reports that no notification channel is enabled                                                                                                              |
| Grafana        | No configuration in the repository. Grafana Cloud has two demo checks, host figures and two dashboards. All eleven alert rules are paused ([details](monitoring.md)) |

## Gaps and risks

Priority: **P1** blocks the first new agency, **P2** belongs in the same release, **P3** can follow.

| #   | Pri | Gap                                                                                 | Why it matters                                                                                                                                    | Fix                                                              |
| --- | --- | ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| 1   | P1  | Production is 28 migrations behind                                                  | Every later step assumes current code                                                                                                             | Separate, approved release with restore point                    |
| 2   | P1  | No off-server backup or restore test                                                | One server failure ends every agency                                                                                                              | Off-server copy for database and files, then a rehearsed restore |
| 3   | P1  | No wildcard DNS, certificate or route                                               | Each agency needs manual work today                                                                                                               | Roadmap stage 5                                                  |
| 4   | P1  | Wildcard route can outrank demo and infrastructure                                  | Wrong application answers, wrong database                                                                                                         | Explicit priorities and a routing test                           |
| 5   | P1  | No reserved names. `xn--` labels are accepted too                                   | `auth`, `admin` or a lookalike could become an agency                                                                                             | One policy used by create and rename                             |
| 6   | P1  | No supported way to create an agency on `main`                                      | Production's was made with hand-written SQL                                                                                                       | Provisioning command, then the dashboard calls the same service  |
| 7   | P1  | No rename, archive or retired-name record                                           | A freed name could be given to someone else and receive old links                                                                                 | Name history. Retired names are never reissued                   |
| 8   | P2  | Suspension is incomplete                                                            | New requests stop, but open live streams continue, and queued message digests and report reminders don't check status (`agencyById()` ignores it) | Check status in workers and close streams                        |
| 9   | P2  | `/api/health` returns 200 with `database: "down"`                                   | A status-only uptime check stays green during an outage                                                                                           | Monitor the body, or add a readiness route                       |
| 10  | P2  | Rate limits trust the proxy's client address                                        | With `TRUST_PROXY` off, everyone shares one sign-in allowance. Behind Cloudflare, with it fully on, a caller may be able to forge the address     | Confirm the live value, then trust named proxies only            |
| 11  | P2  | `DATABASE_OWNER_URL` is used inside the API container for migrations                | A compromised API process would hold schema-owner rights                                                                                          | Move migrations and provisioning to a separate job or role       |
| 12  | P2  | Mail is sent directly with no retry                                                 | A Director's invitation can be lost silently                                                                                                      | Provisioning records delivery and can resend                     |
| 13  | P3  | The web container sends no HSTS header                                              | Only API replies carry it                                                                                                                         | Add to the Caddyfile                                             |
| 14  | P3  | `cps_google` cookie has no `__Host-` prefix                                         | A sibling subdomain could plant one. Low risk, since agencies can't run script on their host                                                      | Rename with the prefix before enabling Google                    |
| 15  | P3  | One host lookup query per request                                                   | Cheap today, and makes suspension immediate                                                                                                       | Leave it. Measure before caching                                 |
| 16  | P3  | Coolify runs migrations after deployment, and a failure doesn't fail the deployment | New code can meet an old schema                                                                                                                   | Additive migrations first, and check the log each release        |

## Existing names that collide with the reserved list

Production's only known agency is `portal`, and demo's is `demo`. Both are on the requested reserved list. A database constraint would therefore break migrations on both. The rule has to apply when a name is created or changed, with these two left in place. The owner confirmed on 16 December 2026 that no real agency uses production yet.

## Not verified

- Production's `TRUST_PROXY` and `WEB_URL_TEMPLATE` values. The settings page was opened but no values were read. `BASE_DOMAIN` must be `cpsdesk.co.uk`, because the live host resolves.
- The server's firewall, disk and memory.
- Hostinger account settings, including who can edit DNS.
- Whether the demo and production file stores are backed up anywhere.
