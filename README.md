# CpsDesk platform

Client portal software for agencies, in English, Arabic, French, German, Spanish and Italian. One deployment serves many agencies; each one lives on its own subdomain (`acme.cpsdesk.com`) and can never see another's data.

This is the rebuild of the original single-agency PHP portal, which remains the reference for features and permissions.

See the [portal workflow guide](docs/engineering/portal-workflows.md) for troubleshooting and the [maintainer register](docs/engineering/workflow-ownership.md) for exceptions.

## Layout

| Path                 | What it is                                                                             |
| -------------------- | -------------------------------------------------------------------------------------- |
| `apps/web`           | React + Vite single-page app, Tailwind, shadcn/ui, i18next (six languages, Arabic RTL) |
| `apps/api`           | NestJS API on Fastify                                                                  |
| `packages/contracts` | Zod schemas shared by the web app and the API                                          |
| `packages/theme`     | Brand colour to theme shades, with WCAG contrast checks                                |
| `packages/db`        | Drizzle schema, migrations, row-level security, seed, test database helper             |
| `packages/config`    | Shared TypeScript settings                                                             |

## Getting started

Needs Node 22+, pnpm 12.23.0 and Docker.

```sh
pnpm install
cp .env.example .env
pnpm services:up     # PostgreSQL, Redis, S3 storage (SeaweedFS), Mailpit
pnpm db:migrate
pnpm db:seed         # two demo agencies: acme (English) and beta (Arabic)
pnpm dev             # API on :3100, web on :5173
```

Open <http://acme.cpsdesk.localhost:5173> or <http://beta.cpsdesk.localhost:5173>. Browsers resolve `*.localhost` to your machine, so no hosts-file changes are needed. Mailpit's inbox is at <http://localhost:8025>.

## How agency isolation works

Three layers, so one mistake can't leak data:

1. **Host.** The API reads the agency from the subdomain (`TenantGuard`). An unknown host gets a plain 404.
2. **Code.** Repositories only run queries inside `withTenant(db, agencyId, ...)`, which sets `app.agency_id` for that transaction alone. Request bodies never choose the agency.
3. **Database.** Every agency-owned table has `agency_id`, a foreign key, an index and a forced row-level security policy. The API connects as `cps_app`, which cannot bypass it. With no agency set, queries return nothing.

`packages/db/test/rls.test.ts` fails if a new table skips any of this, and `apps/api/test/api/isolation/` checks every endpoint across two agencies.

## Opening and managing agencies

An operator runs these in the API container. They need `DATABASE_OWNER_URL`, because the API's own role can't create, rename or close an agency. Pass it to the one command instead of keeping it in the container's environment.

```sh
node dist/cli/agencies.js create --subdomain acme --name "Acme" --locale en \
  --director-name "Sara Ahmed" --director-email sara@example.com
node dist/cli/agencies.js list
node dist/cli/agencies.js rename --subdomain acme --to acme-studio
node dist/cli/agencies.js suspend --subdomain acme      # and reactivate, archive, restore
```

- **Create** adds the agency and its Director, emails the invitation, then checks that the public address answers as this agency. It exits with 1 when a step is unfinished. Running the same command again carries on from there and never makes a second agency; until the Director joins, it sends a fresh invitation.
- **Names** are 3 to 63 characters and can't be reserved (`packages/contracts/src/agency/subdomain/reserved.ts`) or look like a reserved name. A name stays with its agency for good: after a rename nobody else can take the old one, and pages opened there move to the new address with their path and link token.
- **Suspend** closes the address with the usual 404, stops unread-message emails and report reminders, and ends open live streams within 30 seconds. Connected apps are disconnected and stay off after reactivating. **Archive** needs suspension first and also ends every session. Nothing is deleted; there is no delete command.
- **A server for one company** runs the same code with its own `BASE_DOMAIN`. There, `create --dedicated` also allows the name `portal`.

## Branding

Each agency has an optional brand colour (`agencies.brand_color`) and a logo per theme (`agency_logos`, a PNG, JPEG or WebP upload up to 5 MB, re-encoded to WebP; SVG is refused because it can carry script). Both are set under Settings, Branding. `GET /api/agency` returns both; the web app derives the shades with `@cpsdesk/theme` and sets them as CSS variables through the style API, so the Content-Security-Policy stays free of inline styles. Logos are served from `GET /api/agency/logo` under a content-hashed URL. Design tokens are in `apps/web/src/styles/tokens.css`.

## Languages

The portal speaks English (`en`), Arabic (`ar`), French (`fr`), German (`de`), Spanish (`es`) and Italian (`it`). `LOCALES` in `@cpsdesk/contracts` is the list; the database keeps its own copy for its check constraints, and a unit test keeps the two equal. Arabic is the only right-to-left language (`textDirectionOf`), and `INTL_LOCALES` picks the region used for dates, numbers and lists in every language.

- **Which language a visitor sees**: their own pick from the language menu, else the first browser language the portal speaks, else the agency's default (`agencies.default_locale`). Emails and push notifications go out in the language stored for each person, falling back to the agency's default.
- **Web strings** live in `apps/web/src/locales/<language>/`, one JSON file per area, the same files and keys in every language (a test fails otherwise). A key missing in a language shows its English text. Texts are downloaded when someone reads in that language (`shared/i18n/load-texts.ts`); English comes with the app and stands in when they can't be.
- **Server copy** (emails, push lines, spreadsheet headings) is typed `Record<Locale, ...>`, so a language can't be left out.
- **Translation status**: French, German, Spanish and Italian were drafted by machine and are waiting for a native speaker's review. English and Arabic are the reviewed languages. Register: French and German use the formal "vous" and "Sie"; Spanish and Italian use "tú" and "tu".
- **Adding a language**: add it to `LOCALES` and `INTL_LOCALES` in contracts and to the database copy (then generate a migration for the new check constraint, see [Database changes](#database-changes)), add a folder under `apps/web/src/locales/`, a date-picker locale and a menu option on the web, and its copy to each server `Record<Locale, ...>`. The compiler and the locale tests point at anything missed.

## What a visit downloads

Each route names its page's file through `lazyPage`, so people download only the pages they open. A page or a language that can't be downloaded says so and can be tried again. `pnpm build` measures the scripts a first visit to Log In needs, in the biggest language, and fails above the limit in `apps/web/vite/first-visit-limit.ts`.

## Email

`MailService.sendInBackground()` sends over SMTP (Mailpit locally, any provider in production via `SMTP_*`) with the agency's name as the sender and `MAIL_FROM` as the address. It never holds up the request, so a page that mustn't reveal whether an account exists answers in the same time either way. A failed email is tried again for about 70 minutes. `renderEmail()` is the one layout: in the reader's language, Arabic right to left, the button in the agency's colour, and a plain-text part. Links use `WEB_URL_TEMPLATE`.

## Sign-in

- **Password**: argon2id; sessions are random tokens in an HttpOnly cookie (only their hash is stored), ending after 12 hours idle or 7 days. A timeout only ends the browser session: an app connected from it keeps working until it expires, the person signs out of that session or disconnects it, their access ends, or a password reset or change ends that session. Writes must carry an Origin matching the host.
- **Two-step sign-in**: everyone, staff and clients, gives a second code after the password, Google or an invitation. No session exists until it is right: the sign-in waits in `pending_sign_ins` for 15 minutes behind its own cookie. Everyone chooses an authenticator app, which is recommended, or a code by email, except the Director, who uses the app. Someone who becomes the Director with codes by email sets the app up at their next sign-in. Ten one-time recovery codes come with the set-up, which happens at the next sign-in. "Trust this device" skips the code on that browser for 30 days; changing the password ends that. It is on wherever `TWO_STEP_SECRET` is set, which production requires, and always off on demo sites. App secrets are encrypted with that key and codes are stored as keyed hashes, so losing the key means everyone sets it up again: keep a copy outside the server.
- **Someone locked out** uses a recovery code, or the Director resets their two-step sign-in (`POST /api/people/:id/two-step/reset`). For a Director with neither, run `node dist/cli/agencies.js reset-two-step --subdomain acme --email director@acme.com` in the API container.
- **Google** (optional): people with an account under the same verified email sign in; Google never creates accounts. Anyone else lands on `/sign-up/google`, where Google's name and email are filled in and only the company is asked, and their request waits for approval like one from Register. The email comes from the server's own record of the attempt, kept 15 minutes, never from the form. From an invitation page, only the invited email's Google account can finish. Agency servers go through the [shared sign-in service](docs/engineering/shared-google-sign-in.md) at `login.cpsdesk.com` with `GOOGLE_SHARED_URL`, `GOOGLE_SHARED_PORTAL` and `GOOGLE_SHARED_KEY`, so an agency needs nothing in Google and Google shows CpsDesk whatever the portal's domain. A server can use its own Google client instead with `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` and `GOOGLE_REDIRECT_URI`. Either way every agency on a server shares one callback (locally `http://localhost:5173/api/auth/google/callback`), which hands the browser back to the agency's own address with a one-time code bound to that browser.
- **Forgot password**: `POST /api/auth/password-reset` answers 202 whether or not the address has an account and sends at most one email a minute. The link carries a one-time token in its fragment (never sent to a server or a Referer), works for 30 minutes, and only the newest one works. Setting the new password ends every session the person had.
- **Invitations**: someone added without a password gets a 7-day, one-time link (`POST /api/settings/staff`, from Settings, Staff). Accepting it sets their name and password and signs them in. `pnpm db:seed` (and every Playwright run) puts the demo invitee, `new-hire@<agency>.test`, back to "invited". Clients use the same links: staff with `clients.approve` invite a new client's owner (`POST /api/clients`, 7 days), and a client's owner invites up to four teammates (`POST /api/me/team/invites`, 3 days; a live invitation holds a place).
- **Profile photos**: `PUT /api/me/photo` takes a JPG, PNG or WebP up to 5 MB. The API reads the format from the bytes with `sharp` and re-encodes a 512px WebP, so only pixels are kept, and stores it in `user_photos` until file storage arrives. Photos are served from `GET /api/people/:id/photo` under a content-hashed URL, to staff and to the person's own company only.
- **Register**: `POST /api/sign-up` records a client's request for an account (`sign_up_requests`), as the original portal's Register tab did. Nothing can sign in until someone with `clients.approve` approves it on the Clients page (`POST /api/clients/sign-ups/:id/approve`), which creates the client account and emails its owner a link to set their password. The answer is the same for a new address, one with an account and one with an open request.
- **Permissions**: the original portal's catalog (`packages/permissions`), decided on every request; routes are closed unless `@Public()`, and `@RequirePermission()` adds a key.
- **Audit**: `recordAudit()` runs inside the same transaction as the change; the API's role cannot edit or delete audit rows.

## Documents

`/documents` has two tabs, Files and Contracts, with the same layout. `pages.files` opens it for staff, and every client has their own side of it. Old `/files` links still work.

### Files

Staff keep files private to whoever uploaded them, the Director included. The owner shares a file with the team (everyone who holds `pages.files`, or chosen people) and, separately, with client accounts; others may look and download, never change it. Clients see what was shared with their company on the same page, and staff with `clients.details` see it on the client's profile. Routes are under `/api/library` (project and phase files keep `/api/files`).

- **Uploads** (up to 50 MB) are spooled to a temporary file, their type is read from the bytes (`core/storage/upload/file-kind.ts`), and only then do they reach storage under `agencies/<id>/library/`. Programs, HTML and SVG are refused.
- **Downloads** are checked and audited, then redirected to a signed storage link that works for 60 seconds. Previews (a re-encoded picture, a PDF, the start of a text file) go through the API.
- **Sharing with a client** emails its people once per batch, with a count and no file names.
- **A deleted staff account** hands its files to the Director (a trigger in the `library_rls` migration); merging clients moves their shares.

### Contracts

Staff read the contracts of the clients they can see. Writing, sending and taking back needs `contracts.create`, which only the Director has until it is given to a role or a person. Routes are `/api/contracts` for staff and `/api/me/contracts` for clients. Why it works this way is in [decision 0012](docs/engineering/decisions/0012-contract-signing.md).

- **A contract** is written in eight steps and saved as it is typed, or is a PDF: one still to be signed here, or one already signed on paper. Pressing any part of the preview opens the step that writes it. The sections, their order and what each needs before sending are defined once, in `packages/contracts/src/client-contracts/sections.ts`.
- **Its language** is chosen for each contract, whatever language its readers use. The standard wording is in `contracts-wording.json` in all six languages.
- **Signing** is typing your name and agreeing. Each side signs once, and the sender's own signature is added as they send it. Once sent the text is locked. The client can ask for changes, and the team can take it back until the client signs.
- **The dashboard** says what waits for your signature, to staff and clients, and tells staff which contracts end within 30 days.
- **Connected apps** can read contracts, write drafts, send them and take them back once those areas are switched on. They never sign ([page tools](docs/engineering/mcp-page-tools.md)).
- **A reminder** goes to the team, not the client, once before a signed contract ends. Renewing makes a new draft with the next dates.

## Client forms

Staff with `pages.forms` build forms at `/forms` for clients in their scope, and clients answer them on the same address. A form written by a reviewer (`forms.review`, and the Director) goes straight to the client; anyone else's is reviewed first, and is approved or returned with a note. Statuses: in review, with client, returned, answered, withdrawn. Routes are under `/api/forms` (staff), `/api/me/forms` (clients) and `/api/clients/:id/forms` (the profile's Surveys assigned and Responses).

- **A form** holds up to 100 questions (text, paragraph, file, checklist with one or several answers), as one list or in titled sections. Once its client has been able to see it, it can't move to another client. Every save names the version it started from; a clash answers 409 `form_changed`. The builder keeps unsent work in the browser.
- **One answer per company.** Each person's draft is saved as they type; the first to send wins (409 `form_answered`) and answers can't change afterwards. Files (up to 5 MB, type read from the bytes) are uploaded when the answers are sent, not kept in a draft.
- **Reading answers** needs the client in scope, authorship, or the Director; other reviewers see the form without them. Export is an `.xlsx` whose cells are all text. Exports and file downloads are audited.
- **Withdrawing** closes a form for good; "Send again" opens the builder with its questions for any client.
- **Deleting** removes a form in any status with its questions, drafts, answers and files, after typing DELETE. An unanswered one can be deleted by its author or a reviewer, an answered one only by its author or the Director. The request names the version the person saw, so an answer sent meanwhile answers 409 `form_changed`. Notices about it stay without a link, and Tracking keeps the title, the company and who deleted it.
- **A deleted staff account** hands its forms to the Director (a trigger in the `forms_rls` migration); merging clients moves their forms.

## Messages

Private one-to-one chats at `/messages`, text only. Staff with `pages.messages` chat with any colleague. Every client member who has joined, owner or teammate, has their own chat with the Director and another with the company's one account manager. Nobody reads anyone else's, not even the company's owner ([why](docs/engineering/decisions/0007-private-client-chats.md)). Super Admins and Admins don't chat with clients. When the account manager changes, the new one starts fresh chats, and each member can still read their old one. Routes are under `/api/messages`.

- **Messages** can be up to 2,000 characters, may quote one earlier message, and may link one portal item (a project, phase, post or form) the sender can see. A reader who can't open that item sees it locked. The sender can edit or delete a message for 5 minutes. A `clientRef` on each send makes a retry land only once.
- **Live updates** (new messages, ticks, typing, online and last seen) arrive on the shared live stream, `GET /api/live/stream` (one per tab, for staff and client members), through Redis pub/sub when `REDIS_URL` is set and in memory otherwise.
- **Notifications**: a toast in the portal, browser push through `/api/push`, shared with Notifications (`PUSH_PUBLIC_KEY`, `PUSH_PRIVATE_KEY` and `PUSH_SUBJECT`, all three or none; `npx web-push generate-vapid-keys` makes the pair), and one email 15 minutes after a message that is still unread. That email lists each unread chat with its count and newest message. No further email goes out until the person has been back in the portal. Each person can mute a chat, and can turn the email off from Notifications on the Messages page. The email is a delayed BullMQ job in Redis, held in memory when there is no Redis.
- **On a client's profile**, the Director and the client's account manager see their own chat with each active member: its latest three messages, and a button to open it.

## Notifications

Everything that needs a person, at `/notifications`, reached from its menu item (on a phone, a dot on the menu button says something is waiting). Staff with `pages.notifications` and a client company's owner get them; a client's teammates don't, though they keep their emails. Messages keeps its own alerts and isn't listed here. Routes are under `/api/notifications` and `/api/announcements`.

- **What is stored** is the kind of event, what it points at and the few values its sentence needs, so each person reads it in their own language and the link follows the target. Repeated answers to one form merge into one unread row. A deleted target leaves its notices in place, marked as no longer available. Modules record notices through `NotificationRecorder.notify` once their change has committed.
- **Reading**: All and Unread tabs, a category filter, notices grouped by day, ten a page. Opening one reads it; the row menu marks it read or unread, and Mark all as read keeps to the chosen category. Nothing is deleted by hand: a daily job removes read notices after 90 days and all of them after a year.
- **Delivery**: the menu badge updates live on the shared stream, with a short sound in the visible tab (on by default). Browser push goes to people who are away and want that category by push (on by default for forms, calendar and leads); it opens `/notifications?open=<id>`, which reads the notice and goes on to its page. Emails stay where the portal already sent them (forms, calendar, files, leads and announcements), and each can be turned off per category under Preferences.
- **Announcements**: people with `announcements.send` (the Director, unless granted) write one to the team or to client companies, everyone or picked by name, with an optional date, picture (sent straight after, up to 3 MB) and email. Each recipient gets a notice that opens it in full. The Sent tab lists what they sent, or everyone's for the Director, with how many people it reached. Editing changes the title, message, date and picture, never who got it: existing notices take the new title and are marked as edited, with no new alert. Deleting removes the announcement, its picture and every recipient's notice, so unread counts drop. Emails and phone alerts already sent can't be recalled.

## Activity reports

Staff report on their own work at `/activity-reports`: a report of their own (`reports.self`), or one someone requested from them (`reports.create`, one copy per person with a due day). It is filled in, sent, reviewed activity by activity, and sent back or marked as reviewed. Routes are under `/api/activity-reports`.

- **Who sees what**: the Director and holders of `reports.view_all` see everyone's; others see their own and those they requested or review. Someone's own report stays private until it is sent. The rules are in `modules/reports/access`: `report-rules.ts` for what a person may do, `report-scope.ts` for what they may see. Managers and departments join in `reaches` there.
- **Filling in** saves each answer as it is left. A report sent back opens only the activities that need changes. Reviews and plan edits name the version they started from; a clash answers 409 `report_changed`.
- **Reviewing** is for the chosen reviewers who hold `reports.review` or `reports.create`, and for the Director; nobody reviews their own. Only the Director reopens a reviewed report.
- **Reminders**: a request still unsent at 4 pm agency time on its due day gets one notice. The menu badge counts the reports waiting for the person, and the dashboard lists them, with late ones and those waiting for review under Team tasks.
- **Files** go through the API; pictures are re-encoded to WebP. **Templates** hold a list of activities to load into a report or a request.

## Settings

A hub at `/settings` with one page per section (`/settings/<section>`). Only the Director sees and opens it: `settings.manage`, `staff.manage` and `permissions.manage` cannot be assigned, and grants stored by older versions are ignored. The Help Center section is the exception: the Director can give `help.manage` to a role or a person, who then finds that one section there. Other staff who open a Settings address go to their first page, or to their profile if they have none. A client company's owner has their own page at the same address. The permission picker reads active staff names and roles through `/api/settings/permissions/people`. Routes are under `/api/settings`, and every change is recorded for Tracking.

- **General**: the portal name (and its Arabic name), legal name, website, support email and WhatsApp (shown on the signed-out pages and in the client Help Center), the starting language for new people, and the agency's time zone.
- **Sign-in page**: up to eight slides (an image up to 10 MB, re-encoded to WebP, with a caption and an optional second line), shown, hidden and reordered. With none, the sign-in page keeps its built-in slides. `GET /api/agency/slides` serves the shown ones to visitors; a ninth answers 409 `slides_full`.
- **Help Center**: up to fifty questions with a rich-text answer, written once in the agency's own language, shown, hidden and reordered. Clients read the shown ones at `/help` (`GET /api/help-center`), above the support contact and Messages; until there are any, they see only how to reach the agency. A fifty-first answers 409 `help_center_full`.
- **Staff**: invite (a 7-day link by email), edit role, department and manager, resend an invitation, deactivate (which ends the person's sessions, cancels their unused email links and forgets their trusted browsers) and reactivate. Ten a page, filtered by role, department and status. The rules that keep the Director and each person's own account safe live in `modules/settings/access` and answer with a code the page names (`director.role`, `self.active`, `reports_to_loop` and so on).
- **Roles & permissions**: a switch per role and permission, saved together, with a confirmation before granting wider access (`isRisky`). One person can be allowed or denied a single permission whatever their role. The Director's own powers are not listed.
- **Departments**: add, rename, archive and restore. An archived department keeps its people but takes no new ones.

## Tracking

Who changed what in the agency, and when, at `/tracking` for people with `events.view` (the Director, unless granted). Routes are under `/api/audit-events`.

- **Recording**: every audited write calls `recordAudit` inside its own transaction, so a change and its record commit together. The action must be listed in the catalogue in `packages/contracts/src/audit/catalogue.ts` (the API narrows the type, so an unlisted name fails to compile), which gives its area and the before/after values Tracking may show. `recordAudit` copies in the actor's name, role and company and reads the target's label and client from the record itself; a delete passes them, since the record is gone by then. The API's database role can add audit rows but never change or remove them.
- **Reading**: changes grouped by day, ten a page, each a sentence in the reader's language (`locales/<lang>/tracking-sentences.json`, one per action, checked by a test). A row opens what changed, field by field; on a phone it opens a sheet. Search, person, area, client, how it was made and time filter the list and stay in the address. IP address and request id are stored but never leave the API.
- **Keeping**: a daily job removes changes older than 12 months through `prune_audit_events()`, the only way the API can delete audit rows.

## Tests

```sh
pnpm test                         # unit, database and API tests (needs Docker for Testcontainers)
pnpm --filter @cpsdesk/web e2e    # Playwright, desktop and phone, with axe accessibility checks
pnpm lint && pnpm typecheck && pnpm format:check
```

End-to-end tests run against the migrated and seeded compose database, and start the API and web servers themselves if they aren't running. On Windows, `PLAYWRIGHT_CHROMIUM` can point at an installed Chromium binary.

## Database changes

Client Details and the account owner’s Company Settings share the company name, optional legal name (up to 150 characters), phone, WhatsApp, website and description. Migration `0076_client_legal_name` leaves existing legal names blank. Using or changing the legal name does not change the company’s display name.

Migration `0075_client_company_contacts` moves the original demo owners’ phone and WhatsApp values to their companies. It checks every agency, including suspended ones. Any other saved personal number stops the transaction for review. Keep the existing version running until those records have a separate migration decision. The migration takes locks on users and client accounts, so stop writers before applying it and deploy the API and web changes together. Once applied, reverting to the previous app requires restoring the matching pre-migration database backup.

Edit the tables in `packages/db/src/schema/`, then:

```sh
pnpm --filter @cpsdesk/db generate        # writes a migration to packages/db/drizzle
pnpm db:migrate
```

Hand-written SQL (functions, grants, `FORCE ROW LEVEL SECURITY`) goes in a custom migration: `pnpm --filter @cpsdesk/db exec drizzle-kit generate --custom --name <name>`.

Two open branches must not add the same migration number. Whichever merges second merges `main` in and generates its migrations again, with new numbers and timestamps. Drizzle skips a migration whose timestamp is older than the last one applied, without an error.

## Deployment

See the [delivery and recovery checklist](docs/engineering/delivery-and-recovery.md) for image verification, rollback and restore rehearsals.

CI builds one image per app (`apps/api/Dockerfile`, `apps/web/Dockerfile`). The Coolify proxy routes `/api` to the API. Reserve these exact paths for the API as well, ahead of the web fallback, preserving the validated agency host.

- `/.well-known/oauth-authorization-server`
- `/.well-known/oauth-protected-resource`
- `/.well-known/oauth-protected-resource/api/mcp`

With MCP disabled, all three must return 404 without the portal HTML. For `/api/health`, require HTTP 200 and a JSON body with `status` equal to `ok` and `database` equal to `up`. An uptime check that reads only the status should use `/api/health/ready`, which answers 503 when the database is down. Check Redis and workers separately. See the [core reads guide](docs/engineering/mcp-core-reads.md) for the optional staff tools and their approval limits. Check [MCP release gates](docs/engineering/mcp-phase-7.md) and the [release guide](docs/engineering/mcp-release.md) before any rollout.

### Releasing

Coolify deploys the demo on every push to `main` and production on every push to the `production` branch. A merge to `main` is a demo release.

1. Merge to `main`, wait for CI and check the demo.
2. Read the migrations that production doesn't have yet. If one can stop on existing data or breaks the running version, plan it first. The [client company contacts](#database-changes) migration does both.
3. Back up the production database.
4. With the owner's approval, fast-forward `production` to the tested `main` commit. Coolify deploys the API and the web app side by side.
5. Coolify runs the migrations as `cps_owner` after the API deploy, so the new version briefly meets the old schema. A failed migration doesn't fail the deploy. Check the API deploy log for `Migrations applied.` and then check the site.

```sh
node node_modules/@cpsdesk/db/dist/cli/migrate.js   # what Coolify runs, with DATABASE_OWNER_URL set
```

Set `DATABASE_OWNER_URL` in that command (`DATABASE_OWNER_URL=... node ...`), never as an environment variable of the API: anyone who took over the running API could read it there and skip row-level security. The API logs `owner_login_exposed` at start when it finds one.

People who have the portal open during a release keep the old version until they load it again or open a page they hadn't downloaded yet. Built files are kept by browsers for a year, pages are checked with the server every time, and a built file from an earlier release answers 404. A tab that asks for one of those reloads itself into the new version, on the page it was opening. CI checks these rules on the web image (`scripts/web-image/check-caching.mjs`).

All pending migrations run in one transaction, so a failure leaves the old schema under the new version. To go back, redeploy the previous version in Coolify, or move `production` back to the last good commit. If the migrations ran and removed or rewrote data, restore the backup as well.

### Demo site

A demo site sets `DEMO_MODE=true`: every signed-in page then shows a bar to switch between the roles, so a visitor can see each one's view. It lists every role once and names nobody, except the visitor as the Director of their own private demo. The account menu and the profile page do the same. The sample data is stored in one language, and the API shows it in the reader's language (English for one the portal doesn't speak): every seeded value has all six languages, in `packages/db/src/seed/data/translations/` and `packages/db/src/seed/showcase/`, and a test fails when one is missing. Leave it unset on a real portal.

A demo site's own database gets the showcase once: a marketing agency in Riyadh with five clients, eight projects, meetings, chats, posts, forms, an inquiry, shared files and a photo for everyone, written through the API so tracking and notifications fill in too. Run it in the API container, with `DATABASE_OWNER_URL` set; `DEMO_RESET=yes` empties the demo database first, to start over (it refuses on a database holding any other agency). Sign in as `director@demo.test` with the seed password:

```sh
SEED_PASSWORD=... DEMO_SUBDOMAIN=demo DEMO_NAME=CpsDesk node dist/cli/seed-demo-site.js
```

#### Private demos

With `DEMO_LINKS=true` as well, each visitor can get a link to a demo of their own, made on the sales desk. It is filled for their kind of company, ends after a week and has [limits](docs/engineering/decisions/0010-private-demos.md) on what can be added and deleted. A process of its own, the demo keeper, makes and deletes these copies. See the [setup guide](docs/engineering/private-demos.md).

#### Sales desk

`SALES_DESK=true` turns a server of its own into the place where demo requests from the website arrive and are answered with a private demo. It has two pages, Demo requests and Demo links, in English only. Of the portal's own pages only the profile stays, for passwords and two-step sign-in. It talks to the demo site with a key and never runs on a demo. See the [setup guide](docs/engineering/sales-desk.md).

### Session recording

A site can record how people use it with [Microsoft Clarity](https://clarity.microsoft.com). It is off until the web container has `CLARITY_PROJECT_ID`, the ID of a Clarity project of its own: give the demo and production different ones, and leave it unset locally. The variable is read when the container starts, so redeploy or restart the web app after changing it. Only then does the Content-Security-Policy let Clarity's script in.

- **Consent**: everyone who signs in is recorded, without a question or a switch. A small notice in the corner says so until it is closed, once per browser. The app tells Clarity nothing about consent, so in the EEA, the UK and Switzerland Clarity sets no cookies and counts each page load as its own visit. Its advertising cookie is blocked everywhere. The sign-in and invitation pages never start it.
- **Masking**: the app masks the whole page, whatever mode the Clarity project uses, so text, pictures and typing don't reach Microsoft. A site with sample data only, like the demo, can set `CLARITY_SHOW_TEXT=true` on the web container to show its text in recordings; what is typed into fields stays hidden, but shows once it is saved and appears on a page. Never set it on a site with real clients. Don't add unmask rules in Clarity's settings. Page addresses and section titles are sent, so keep names and other personal details out of both.
- **Links**: Clarity reports the address of each clicked link even when masked. `features/session-recording/hide-link-targets.ts` keeps emails, phone numbers and file links out of it. The `download` attribute isn't masked either, so leave the file name to the API.

Before setting the ID on a real portal, name Clarity and its cookies in its privacy policy, as Microsoft advises, since the notice in the corner only gives the purpose and links there (`PRIVACY_URL` in `recording-notice.tsx`).

### Optional directory gateway

[Connect](docs/engineering/mcp-gateway.md) is a separate service in `apps/connect` for Claude and ChatGPT. It uses a dedicated company registry, PostgreSQL database and Redis. Follow the [operations guide](docs/engineering/mcp-gateway-operations.md) to install it. Company servers opt in separately with `MCP_GATEWAY` and the [Connected Apps controls](docs/engineering/mcp-release.md). Local portal development and portals with the switch off do not require this service.
