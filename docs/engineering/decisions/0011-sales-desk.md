# Give sales a site and a database of its own

## Decision

Demo requests from the website, and the private demos that answer them, are handled at `sales.cpsdesk.com`. It runs the same images as every portal, with `SALES_DESK=true`, as an environment of its own: its own API, web app, database and Redis. Inside, it is one agency whose Director is the salesperson.

It can't be a page of the main demo. Anyone who signs in there can switch to the Director, so every visitor would read the names, emails and messages of the others. It can't be a page of an agency's portal either, because the requests belong to CpsDesk and not to that agency. A separate project would have needed its own sign-in, two-step codes, tables and design from the start.

The demo site still makes and deletes the demos. The sales desk's server asks it to, with a key. Each side holds only what it needs:

| | Sales desk | Demo site |
|---|---|---|
| Visitor's name and company | Yes | Yes, for the welcome page and the copy |
| Email, phone, message, notes | Yes | Never sent |
| Personal link | Yes, with the request | Its hash |
| Who made, extended or stopped a demo | Yes, in its audit log | No |

The website sends requests with a second key, from its server. Neither key ever reaches a browser, so nothing had to be opened to other origins.

The desk is in English only, which the owner chose on 27 December 2026. Its texts are in one file in `apps/web/src/features/sales/site/`, so the six-language rule doesn't apply there.

The desk keeps each personal link as it is, so the Director can show it or email it again, which the owner asked for on 28 December 2026. Whoever can read the desk's database can therefore open a visitor's demo. It holds sample data and what the visitor typed, and it ends after its days. The lists never carry a link: a page asks for one demo's link at a time.

## Consequences

- If the demo site is down, requests still arrive and can be followed up. The Demo links page says so and offers another try.
- Whoever holds the demo key can list, make and delete demos. They can't sign in, and can't reach an agency's portal.
- One more environment to update and back up. It deploys the same images, so a release reaches it like any other.
- A request answered twice at once makes one demo. The second one is deleted again.

## Verification and reversal

`apps/api/test/api/sales/` covers both keys, the requests and the demos, `apps/api/test/api/isolation/demo-requests.test.ts` covers other agencies, and `apps/web/e2e/sales/` runs the desk against a real demo site. To go back, remove `DEMO_DESK_KEY_HASH` from the demo, which closes its side, then delete the environment. Requests have no other home, so export what is needed first.
