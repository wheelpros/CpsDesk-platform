# Give each demo visitor an agency of their own

## Decision

A visitor gets a personal link from the [sales desk](0011-sales-desk.md). It opens a copy of the demo made for them, filled with sample data for their kind of company, at an address of its own such as `demo-x7k2m9qa.cpsdesk.com`. The copy ends after a few days and is deleted.

A copy is an ordinary agency in the demo's database. The rules that keep agencies apart already keep visitors apart: the address decides the agency, every query runs inside it, and row-level security refuses the rest. Several visitors at once need nothing more. The alternative was a "visitor" inside the one demo agency, which would have needed a second kind of separation in every module.

A separate process, the demo keeper, makes and deletes copies. Creating or deleting an agency needs the database owner's login, which skips row-level security. The API never holds it. The keeper takes no requests: its orders are rows in `demo_links`, and it deletes only an agency that has a row in `demo_copies`, which nothing but the keeper can write.

A copy refuses every change that isn't on an approved list. A visitor is a stranger with a Director's account, so a new route is closed in copies until someone puts it on the list. `every-action.test.ts` fails until they decide. The owner set the numbers on 27 December 2026: five additions and two deletions on each page, and no uploads.

The link's code is 128 random bits. The demo site stores only its hash and gives the address out once, when the link is made. The sales desk keeps it from there ([decision 0011](0011-sales-desk.md)). Opening the welcome page starts nothing, because chat apps and email scanners open links too. The button does, and gives the browser a pass that works once, for one minute, on the copy's own address.

## Consequences

- Whoever has the link can enter, colleagues included. That is wanted. Stopping the demo signs everyone out at once.
- Visitors' names and companies are personal data. They live in `demo_links` and in the visitor's own copy, which carries the company's name and has the visitor as its Director. No page of the demo site lists them, only the sales desk's server can read them there, and deleting a link deletes them and the copy. How to reach a visitor is kept on the sales desk alone. Session recordings of the demo mask them.
- Copies send no email, connect no AI apps and store no uploads, so a visitor can't use one to reach anyone else.
- The keeper holds the owner's login. Give its variables the same care as the database's own password, and never add them to the API.
- New sample text needs all six languages, and no two entries may share a wording with different translations. `demo-text.test.ts` checks both.

## Verification and reversal

`apps/api/test/api/demo/` covers entry, limits and the list of approved actions, and `apps/api/test/api/isolation/demo-links.test.ts` covers other agencies. `packages/db/test/demo-copies.test.ts` checks that deleting a copy leaves no row behind and touches no other agency. To go back, delete the links, wait for the keeper to clear their copies, then set `DEMO_LINKS=false`. Revisit this if visitors need to upload, or if demos have to outlive a few weeks.
