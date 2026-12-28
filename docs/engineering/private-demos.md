# Private demos

The [sales desk](sales-desk.md) gives each visitor a link to a demo of their own. [Decision 0010](decisions/0010-private-demos.md) explains the design. It exists only where `DEMO_MODE` and `DEMO_LINKS` are both on, never on a real portal.

| Step | Where | What happens |
|---|---|---|
| 1 | Sales desk, **Create demo** | The salesperson checks the visitor's name, company, industry and the days. The link can be copied, emailed and shown again |
| 2 | Demo keeper | Makes the copy, usually in under half a minute |
| 3 | `/try/<code>` on the main demo | Welcomes the visitor. Their days start when they press **Open my demo** |
| 4 | `/demo` on the copy's address | Spends the one-minute pass and signs them in as the Director, under their own name |
| 5 | The copy | Shows the time left and what can still be added and deleted on each page |
| 6 | Demo keeper | Deletes the copy some days after it ends. The visitor stays on the list until the salesperson deletes them |

A link nobody opens ends by itself. While a copy is kept, **Give more time** opens it again with everything the visitor did.

## Settings

On the API and the keeper, with the same values on both:

| Variable | Default | Meaning |
|---|---|---|
| `DEMO_MODE`, `DEMO_LINKS` | `false` | Both `true` turn private demos on |
| `DEMO_SUBDOMAIN` | `demo` | The main demo's first label. The links start with its address, and it takes no sign-ups |
| `DEMO_DESK_KEY_HASH` | none | The hash of the [sales desk's key](sales-desk.md#keys). Without it, nobody can make a link |
| `DEMO_CONTACT_URL` | `https://cpsdesk.com/contact/` | Where **Talk to us** leads |
| `DEMO_LINKS_LIMIT` | 20 | Demos open at once |
| `DEMO_LINK_UNOPENED_DAYS` | 14 | How long a link waits to be opened |
| `DEMO_COPY_KEPT_DAYS` | 7 | How long an ended copy is kept |
| `DEMO_COPY_ADDITIONS`, `DEMO_COPY_DELETIONS` | 5, 2 | What a visitor can add and delete on each page |

## Demo keeper

It runs from the API's image as an application of its own:

```sh
node dist/cli/demo-keeper.js
```

- **Variables:** everything the API has, plus `DATABASE_OWNER_URL`. The API itself must never have that one.
- **Network:** no domain and no public port. It answers only the image's health check, on `API_PORT`, and turns unhealthy after three minutes without a finished round.
- **Copies of itself:** one is enough. A second one waits, so a rolling deploy is safe.
- **Restarts:** a copy it was making is thrown away and started again.

It refuses to start when `DEMO_LINKS` is off. It logs `demo_copy_made` and `demo_copy_removed` with the link's id, never with the visitor's name. A copy that couldn't be made shows **Couldn't be made** in the list, and the reason is in the log. Delete that link and create a new one.

## Addresses and certificate

Copies answer at `demo-` and eight letters or digits. Every new address needs a certificate at once, so they share a wildcard one. The [routing guide](multi-tenancy/infrastructure.md) has the resolver and the labels. For copies, narrow both rules to the copies' own pattern, because `demo-files` is the file store:

```text
HostRegexp(`^demo-[2-9a-hjkmnp-z]{8}\.cpsdesk\.com$`)
```

A wildcard certificate needs a DNS challenge, and the proxy needs a token to answer it. The `cpsdesk.com` zone is at Cloudflare, so use a Cloudflare token limited to that zone, as the [routing guide](multi-tenancy/infrastructure.md#2-wildcard-certificate) describes. It is live since 28 December 2026. The two routes are a dynamic file in the proxy, `demo-copies.yaml`, so a deploy of the demo never touches them.

To try the token again, issue from the staging authority for a name one level down, such as `*.cert-check.cpsdesk.com`. A staging certificate for `*.cpsdesk.com` stays loaded in the proxy and can be served in place of the real one.

## Going live

Each step needs the owner's approval.

1. Merge and deploy to the demo with `DEMO_LINKS` still off. Check that the migrations ran.
2. The owner creates the Cloudflare token and pastes it into the proxy's settings. Issue the wildcard certificate, first against staging. The proxy restarts for this, so every site on the server stops answering for a few seconds.
3. Add the routes for the copies, then one `*` record to the server. Check that `demo`, `demo-files` and `coolify` still answer as before.
4. Create the keeper in Coolify, with the variables above.
5. Set `DEMO_LINKS=true` on the API and the keeper, and restart both. Sign-up on the main demo closes.
6. [Set up the sales desk](sales-desk.md#going-live). Make a link there, open it on a phone, add something, stop it and delete it. Check that the keeper logs `demo_copy_removed`.

The main demo keeps its data, accounts and password. No page on it shows a visitor's name, so nobody who signs in there learns who else has a demo.

To turn it off, delete every link, wait for the keeper to remove the copies, and set `DEMO_LINKS=false`.

## Everyday care

- **Starting the main demo over:** `DEMO_RESET=yes` refuses while any copy exists. Delete the links first.
- **A new route** in the API is refused in copies. Add it to `approved-actions.ts` or `refused-actions.ts` in `apps/api/src/modules/demo/limits/`; a test fails until it is in one of them.
- **A new type of company** is a folder of texts in `packages/db/src/seed/showcase/`, in the shape of `sample-texts.ts`. Add it to `DEMO_BUSINESS_TYPES` in the schema and in the contracts, to `sampleSets`, and to `samples` in `apps/web/src/features/sales/site/sales-strings.json`. Then point the industries it fits at it in `packages/contracts/src/sales/industries.ts`. Invent every name, and check that no real company uses it.

## On your own machine

Copies need the keeper running beside `pnpm dev`, and a [sales desk](sales-desk.md#on-your-own-machine) to ask for them. Put this in `.env`, where `acme` from `pnpm db:seed` plays the main demo:

```sh
DEMO_MODE=true
DEMO_LINKS=true
DEMO_SUBDOMAIN=acme
DEMO_DESK_KEY_HASH=<the hash that server-key.js prints>
```

Then build the API and run `node apps/api/dist/cli/demo-keeper.js` with `API_PORT=3121`, because the API has its own port. The browser tests start all of this themselves: the demo site's ports are in `apps/web/playwright.config.ts`, and `E2E_DEMO_API_PORT` moves them.
