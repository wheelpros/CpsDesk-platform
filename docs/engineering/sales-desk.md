# Sales desk

`sales.cpsdesk.com` receives demo requests from the website and runs the [private demos](private-demos.md) that answer them. [Decision 0011](decisions/0011-sales-desk.md) explains why it is a site of its own.

| Page | What it does |
|---|---|
| Demo requests | Lists who asked, with a status (New, Contacted, Demo sent, Closed), a note, and **Create demo**, which fills in their details and marks the request as Demo sent |
| Demo links | Lists every private demo. **New demo link** makes one for someone who didn't use the form. A demo can get more time, be stopped or be deleted |

**Show link** opens a demo's personal link at any time. **Send email** sends it to the visitor's address from the sales site's own mail settings, or the salesperson copies it and sends it. If the mail server refuses the email, the window says so. Deleting a demo deletes its link and keeps the request, ready for another one. Deleting a request keeps its demo running, but the link goes with the request.

The industry a visitor is in decides the sample data in their demo: `industries.ts` gives each one the closest of the six sets the demo site has. The demo site is told only the set, which the Demo links page shows as **Sample data**.

Both pages need `settings.manage`, which only the Director has.

Signing in takes the password and a [code by email](multi-tenancy/security.md#two-step-methods), so nobody gets in while the site's mail is down, except with a recovery code or on a trusted device.

## Settings

The API needs everything a portal's API needs in production, `TWO_STEP_SECRET`, `REDIS_URL` and the mail settings included, and these:

| Where | Variable | Meaning |
|---|---|---|
| Sales API | `SALES_DESK=true` | Turns the desk on. The API refuses to start with `DEMO_MODE` as well |
| Sales API | `DEMO_SITE_URL` | The main demo's address, such as `https://demo.cpsdesk.com` |
| Sales API | `DEMO_SITE_KEY` | The key for the demo site |
| Demo API | `DEMO_DESK_KEY_HASH` | The hash of that key |
| Sales API | `DEMO_REQUESTS_KEY_HASH` | The hash of the website's key. Without it the desk takes no requests |

Leave `CLARITY_PROJECT_ID` unset on the web app, so visitors' details are never recorded.

## Keys

Make one key for each connection, in any API container:

```sh
node dist/cli/server-key.js
```

It prints the key, for the server that calls, and its hash, for the server that is called. Nothing is stored. To replace a key, run it again, change both sides and restart them. That connection fails between the two restarts.

## Sending requests from the website

The website's server posts to `https://sales.cpsdesk.com/api/sales/intake`. Never call it from the page, because that would show the key to everyone.

```sh
curl -X POST https://sales.cpsdesk.com/api/sales/intake \
  -H "Authorization: Bearer $DEMO_REQUESTS_KEY" \
  -H "Content-Type: application/json" \
  -d '{"name":"Sara Ahmed","company":"Example Legal","email":"sara@example.com","industry":"law_firm"}'
```

| Field | Rule |
|---|---|
| `name`, `company`, `email` | Required. A name has up to 120 characters, a company up to 80 |
| `phone`, `message` | Optional. A message has up to 2,000 characters |
| `industry` | Optional: a key from `packages/contracts/src/sales/industries.ts`, such as `law_firm`, `restaurants` or `other`. Leave it out when the visitor didn't say |

It answers 204 when the request is stored, 400 when a field is wrong and 401 when the key is. Keeping robots out of the form is the website's part.

## Going live

Each step needs the owner's approval, and the owner pastes the secrets. Do the demo's own [going-live steps](private-demos.md#going-live) first.

1. Check that the server has memory to spare for one more API, web app, Postgres and Redis.
2. In Coolify, create the `sales` environment with those four. Build from `main`, like the demo, because the two talk to each other, but deploy by hand. Route `/api` to the API and keep its paths, as on any portal.
3. Point `sales.cpsdesk.com` at the server and wait for its certificate.
4. In the database, make the two roles in `docker/postgres/init/00-roles.sh`. Set the variables above on the sales API, for running only and not for the build. The migration command runs after each deploy and carries the owner's database login itself: `DATABASE_OWNER_URL=... node node_modules/@cpsdesk/db/dist/cli/migrate.js`.
5. Open the site and its Director. The invitation arrives by email:

   ```sh
   node dist/cli/agencies.js create --subdomain sales --name "CpsDesk Sales" --locale en \
     --director-name "..." --director-email ...
   ```

6. Set `DEMO_DESK_KEY_HASH` on the demo's API and restart it.
7. Make a demo by hand, open its link on a phone, then stop and delete it.
8. Send one request with the command above, answer it with a demo, and delete both.
9. Add the sales database to the backups. It is the only place that keeps the requests.

To turn it off, delete the demos first, because only the desk can.

## On your own machine

The desk needs a demo site beside it, so it takes two APIs. The browser tests start all of it themselves (`pnpm --filter @cpsdesk/web e2e e2e/sales`), and `apps/web/playwright.config.ts` has the settings and ports to copy.
