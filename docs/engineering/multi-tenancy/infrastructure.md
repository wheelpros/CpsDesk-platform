# DNS, certificates and routing

Section 1 and the last column of section 4 describe what is live. The rest is the recipe for a shared platform, where one server answers for many agencies. Only [private demos](../private-demos.md) use its wildcard certificate and routes, because since 16 December 2026 each new agency gets its own server and domain. The recipe uses `example.com`.

## 1. Live addresses

The zone for `cpsdesk.com` is at Cloudflare, with every record set to **DNS only**. Every named address on our server has its own A record, route and certificate from the HTTP challenge. The `*` record sends every other name to the server, where only the private demos' addresses are answered, with a wildcard certificate.

| Name                 | Value           | Serves                                               |
| -------------------- | --------------- | ---------------------------------------------------- |
| `@`                  | `72.61.167.209` | The company website, on another server               |
| `demo`, `demo-files` | `179.67.214.38` | The demo and its file store                          |
| `sales`              | `179.67.214.38` | The [sales desk](../sales-desk.md)                   |
| `login`              | `179.67.214.38` | [Shared Google sign-in](../shared-google-sign-in.md) |
| `mcp`                | `179.67.214.38` | The [gateway for connected apps](../mcp-gateway.md)  |
| `coolify`            | `179.67.214.38` | Coolify                                              |
| `*`                  | `179.67.214.38` | [Private demos](../private-demos.md)                 |

The first agency runs on the same server at an address on its own domain.

A new agency needs two records pointing to its own server, one for the portal and one for the file store, and then the environment in section 4. The agency picks both addresses on a domain it owns:

- **Portal on a subdomain**, such as `portal.acme.com`. The usual choice, because the bare domain often holds the company's website.
- **Portal on the bare domain**, such as `acme.com`. The configuration allows it, but it hasn't been tried on a live server. `www.acme.com` isn't answered as the portal, so redirect it.
- **File store** on any other address, such as `files.acme.com`. It is set in `S3_ENDPOINT` and has no tie to the portal's name.

### The earlier domain

The platform used `cpsdesk.co.uk` until 16 December 2026, with its zone at Cloudflare for part of that day. Its routes and its Cloudflare zone were removed, and its name servers are back at Hostinger. Nothing should use it.

Three things learned from the move:

- Never accept Cloudflare's record scan unchecked. It missed two of seven names and proposed **Proxied** for the rest.
- Check DNSSEC, CAA and mail records first, and ask both providers for every name before changing the name servers.
- When leaving a provider, change the name servers first, and delete the zone only once the registry lists the new ones.

## 2. Wildcard certificate

Live for `*.cpsdesk.com` since 28 December 2026, for the private demos. A wildcard needs the DNS challenge, and the domain's zone has to be at Cloudflare first. The present HTTP resolver stays as it is for the existing sites.

1. The owner creates a Cloudflare API token with **Zone / Zone / Read** and **Zone / DNS / Edit**, limited to that zone. They paste it into Coolify's proxy environment themselves as `CF_DNS_API_TOKEN`. It never goes in the repository or in chat.
2. Add a second resolver to the Traefik command in Coolify. Its own storage file makes it removable:

```text
--certificatesresolvers.wildcard.acme.dnschallenge.provider=cloudflare
--certificatesresolvers.wildcard.acme.dnschallenge.resolvers=1.1.1.1:53,1.0.0.1:53
--certificatesresolvers.wildcard.acme.storage=/traefik/acme-wildcard.json
--certificatesresolvers.wildcard.acme.caserver=https://acme-staging-v02.api.letsencrypt.org/directory
```

3. Issue once against the staging authority above. Then remove the `caserver` line and the storage file, restart the proxy and issue the real one.

**Cover:** `*.example.com` covers one level. The apex isn't included, so it needs its own certificate.

**Renewal:** Traefik renews by itself well before expiry, as long as the token works. An alert on the certificate's remaining days (under 21) catches a broken token with weeks to spare.

**Recovery:** if issuing fails, read the proxy log, check the token's zone and permissions, and retry against staging first, because the real authority limits repeated failures. If the wildcard can't be fixed in time, name single hosts in the tenant router and use the HTTP resolver for them.

## 3. Wildcard routes

Labels on the two shared applications. Coolify doesn't repair labels that were edited by hand, so this file is the copy to restore from. Replace the service names with the ones Coolify generated.

```text
# Web application
traefik.http.routers.tenant-web.rule=HostRegexp(`^[a-z0-9-]+\.example\.com$`)
traefik.http.routers.tenant-web.entryPoints=https
traefik.http.routers.tenant-web.priority=10
traefik.http.routers.tenant-web.service=<web service>
traefik.http.routers.tenant-web.tls.certresolver=wildcard
traefik.http.routers.tenant-web.tls.domains[0].main=*.example.com

# API application
traefik.http.routers.tenant-api.rule=HostRegexp(`^[a-z0-9-]+\.example\.com$`) && PathPrefix(`/api`)
traefik.http.routers.tenant-api.entryPoints=https
traefik.http.routers.tenant-api.priority=20
traefik.http.routers.tenant-api.service=<API service>
traefik.http.routers.tenant-api.tls.certresolver=wildcard
traefik.http.routers.tenant-api.tls.domains[0].main=*.example.com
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

When the labels are in place, add one Cloudflare record: `*`, A, the server's address, DNS only. A named record always beats the wildcard.

**Check:** `/api/agency` on a real agency, `demo` and `files` still reaching their own service, and an unknown name answering 404 from `/api/agency`.

**Back out:** delete the `*` record, then the labels. Named hosts are unaffected throughout.

## 4. Environment

| Variable             | Shared platform                              | An agency's own server                                                                               |
| -------------------- | -------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `BASE_DOMAIN`        | `example.com`                                | the portal's address without its first label: `acme.com` for `portal.acme.com`, `com` for `acme.com` |
| `WEB_URL_TEMPLATE`   | `https://{subdomain}.example.com`            | `https://{subdomain}.` and then `BASE_DOMAIN`                                                        |
| `S3_ENDPOINT`        | the file store's address                     | the file store's address                                                                             |
| `TRUST_PROXY`        | `uniquelocal`                                | `uniquelocal`                                                                                        |
| `DATABASE_OWNER_URL` | only for migrations and the agencies command | the same                                                                                             |

With `TRUST_PROXY` off, every visitor shares the proxy's address, and so one sign-in allowance.

## 5. Cloudflare's proxy, later and separately

Turning on the orange cloud with **Full (Strict)** hides the server's address and adds protection. It also puts a second proxy in front, so first:

- Add Cloudflare's published ranges to Traefik's `forwardedHeaders.trustedIPs` and to `TRUST_PROXY`, or rate limits count Cloudflare instead of people.
- Allow ports 80 and 443 from those ranges only.
- Test uploads of 50 MB and a live stream that stays open for ten minutes.

## Sources

[Coolify DNS challenge](https://coolify.io/docs/core/networking/proxy/traefik/dns-challenge), [Cloudflare token permissions for ACME](https://go-acme.github.io/lego/dns/cloudflare), [Traefik rule priority](https://doc.traefik.io/traefik/reference/routing-configuration/http/routing/rules-and-priority/).
