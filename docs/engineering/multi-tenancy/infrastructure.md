# DNS, certificates and routing

How `*.cpsdesk.co.uk` reaches the shared platform. Section 1 was approved by the owner and completed on 16 December 2026. Sections 2 and 3 haven't been applied, and each needs the owner's written approval.

## 1. Move DNS to Cloudflare

Done on 16 December 2026:

1. Hostinger held exactly seven records. DNSSEC was off (no DS record), and there was no CAA or mail record.
2. `cpsdesk.co.uk` was added to Cloudflare on the **Free** plan. Cloudflare's scan missed `coolify` and `demo-files`, and proposed **Proxied** for the rest. Both were corrected, so never accept the scan unchecked.
3. All seven records are **DNS only** (grey cloud):

| Name                                               | Type  | Value           |
| -------------------------------------------------- | ----- | --------------- |
| `@`                                                | A     | `2.57.91.91`    |
| `www`                                              | CNAME | `cpsdesk.co.uk` |
| `portal`, `demo`, `coolify`, `files`, `demo-files` | A     | `179.67.214.38` |

4. Cloudflare's two servers were asked directly for all seven names and gave the same addresses as Hostinger.
5. The name servers were changed at Hostinger to `monroe.ns.cloudflare.com` and `noel.ns.cloudflare.com`. The `.uk` registry listed them within minutes, and Cloudflare shows the zone as active. Some resolvers keep the old pair for up to a day, which is harmless while both sides agree.
6. All seven names give the same addresses as before through 1.1.1.1 and 8.8.8.8, with valid certificates. Both `/api/health` pages report the database up.

**Back out:** set the name servers back to `pixel.dns-parking.com` and `byte.dns-parking.com`. Until the move has been stable for a week, make any record change on both sides.

The `*` record is added in step 3, after the routes exist.

## 2. Wildcard certificate

A wildcard needs the DNS challenge. The present HTTP resolver stays as it is for the existing sites.

1. The owner creates a Cloudflare API token with **Zone / Zone / Read** and **Zone / DNS / Edit**, limited to `cpsdesk.co.uk`. They paste it into Coolify's proxy environment themselves as `CF_DNS_API_TOKEN`. It never goes in the repository or in chat.
2. Add a second resolver to the Traefik command in Coolify. Its own storage file makes it removable:

```text
--certificatesresolvers.wildcard.acme.dnschallenge.provider=cloudflare
--certificatesresolvers.wildcard.acme.dnschallenge.resolvers=1.1.1.1:53,1.0.0.1:53
--certificatesresolvers.wildcard.acme.storage=/traefik/acme-wildcard.json
--certificatesresolvers.wildcard.acme.caserver=https://acme-staging-v02.api.letsencrypt.org/directory
```

3. Issue once against the staging authority above. Then remove the `caserver` line and the storage file, restart the proxy and issue the real one.

**Cover:** `*.cpsdesk.co.uk` covers one level. The apex isn't included, and Hostinger keeps serving its own certificate there.

**Renewal:** Traefik renews by itself well before expiry, as long as the token works. An alert on the certificate's remaining days (under 21) catches a broken token with weeks to spare.

**Recovery:** if issuing fails, read the proxy log, check the token's zone and permissions, and retry against staging first, because the real authority limits repeated failures. If the wildcard can't be fixed in time, name single hosts in the tenant router and use the HTTP resolver for them.

## 3. Wildcard routes

Labels on the two shared applications. Coolify doesn't repair labels that were edited by hand, so this file is the copy to restore from. Replace the service names with the ones Coolify generated.

```text
# Web application
traefik.http.routers.tenant-web.rule=HostRegexp(`^[a-z0-9-]+\.cpsdesk\.co\.uk$`)
traefik.http.routers.tenant-web.entryPoints=https
traefik.http.routers.tenant-web.priority=10
traefik.http.routers.tenant-web.service=<web service>
traefik.http.routers.tenant-web.tls.certresolver=wildcard
traefik.http.routers.tenant-web.tls.domains[0].main=*.cpsdesk.co.uk

# API application
traefik.http.routers.tenant-api.rule=HostRegexp(`^[a-z0-9-]+\.cpsdesk\.co\.uk$`) && PathPrefix(`/api`)
traefik.http.routers.tenant-api.entryPoints=https
traefik.http.routers.tenant-api.priority=20
traefik.http.routers.tenant-api.service=<API service>
traefik.http.routers.tenant-api.tls.certresolver=wildcard
traefik.http.routers.tenant-api.tls.domains[0].main=*.cpsdesk.co.uk
```

The README lists three `/.well-known` paths that also belong to the API. Give them the API router's treatment, at priority 20.

**The priorities are not optional.** Traefik ranks routes by rule length when none is set. A rehearsal on 16 December 2026 with Traefik 3.8 in local containers showed what happens:

| Request              | Priorities 10 and 20 | No priorities      |
| -------------------- | -------------------- | ------------------ |
| `demo` `/`           | demo web             | demo web           |
| `demo` `/api/agency` | demo API             | **shared API**     |
| `files` `/`          | file store           | **shared web**     |
| `agency1`, `agency2` | shared web and API   | shared web and API |
| apex, `a.b.cpsdesk…` | not matched          | not matched        |

Every existing route has a rule longer than 20 characters, so it wins without being changed.

When the labels are in place, add one Cloudflare record: `*`, A, `179.67.214.38`, DNS only. A named record always beats the wildcard.

**Check:** `/api/agency` on a real agency, `demo` and `files` still reaching their own service, and an unknown name answering 404 from `/api/agency`.

**Back out:** delete the `*` record, then the labels. Named hosts are unaffected throughout.

## 4. Environment

| Variable             | Shared platform                              | A company's own server         |
| -------------------- | -------------------------------------------- | ------------------------------ |
| `BASE_DOMAIN`        | `cpsdesk.co.uk`                              | the company's domain           |
| `WEB_URL_TEMPLATE`   | `https://{subdomain}.cpsdesk.co.uk`          | the same pattern on its domain |
| `TRUST_PROXY`        | `uniquelocal`                                | `uniquelocal`                  |
| `DATABASE_OWNER_URL` | only for migrations and the agencies command | the same                       |

With `TRUST_PROXY` off, every visitor shares the proxy's address, and so one sign-in allowance.

## 5. Cloudflare's proxy, later and separately

Turning on the orange cloud with **Full (Strict)** hides the server's address and adds protection. It also puts a second proxy in front, so first:

- Add Cloudflare's published ranges to Traefik's `forwardedHeaders.trustedIPs` and to `TRUST_PROXY`, or rate limits count Cloudflare instead of people.
- Allow ports 80 and 443 from those ranges only.
- Test uploads of 50 MB and a live stream that stays open for ten minutes.

## Sources

[Coolify DNS challenge](https://coolify.io/docs/core/networking/proxy/traefik/dns-challenge), [Cloudflare token permissions for ACME](https://go-acme.github.io/lego/dns/cloudflare), [Traefik rule priority](https://doc.traefik.io/traefik/reference/routing-configuration/http/routing/rules-and-priority/).
