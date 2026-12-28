# CpsDesk platform

Multi-agency rebuild of the CpsDesk client portal. See README.md for setup and layout. The old PHP portal (`D:\OrbsAI\CpsDesk`) is the reference for features and permissions; never modify it from here.

## Rules that keep agencies apart

- Every agency-owned table: `agency_id uuid NOT NULL` with a foreign key to `agencies`, an index, `UNIQUE (agency_id, id)`, the `tenantPolicy` from `schema/core/tenancy.ts`, and `FORCE ROW LEVEL SECURITY` in a custom migration. `packages/db/test/rls.test.ts` enforces this.
- Database access lives in `*.repository.ts` files only, and every query runs inside `withTenant(db, agencyId, ...)`. The agency comes from `@CurrentAgency()`, never from a request body or query string.
- Every new endpoint that reads or writes agency data gets a cross-agency case in `apps/api/test/api/isolation/<module>.test.ts`.
- Unknown agency, another agency's id and a malformed id all return the same 404.

## Engineering workflow

Read [the handbook](docs/engineering/README.md) and select relevant project skills under `.agents/skills/<name>/SKILL.md`. Start with `cpsdesk-engineering-standards` for changes. Use the local guides directly when skill discovery is unavailable. Keep the two instruction files aligned.

- Split by responsibility within the owning feature. Keep source within the ESLint 300-line limit. Smaller review thresholds are guidance. Preserve contracts and regression coverage when extracting code.
- Keep changes focused. Use [the review checklist](docs/engineering/code-review-checklist.md) and report checks and remaining gaps. A plan or local implementation never authorizes remote changes.
- For MCP work consult [the registration plan](docs/engineering/mcp-registration.md). Access areas and tools follow [decision 0006](docs/engineering/decisions/0006-mcp-access-by-area.md). Every area ships switched off; only `whoami` is switched on, on the demo. The [release guide](docs/engineering/mcp-release.md) lists the switches. Turning an area on needs the owner's approval and ships with its tools, and a change made through a connected app needs the person's confirmation in chat.

## Code conventions

- API modules: `controller` parses and calls the service; `service` holds business rules; `repository` touches the database. Browser and AI routes call the same service.
- Request and reply shapes come from `@cpsdesk/contracts`. Validate bodies with `new ZodPipe(schema)`.
- Errors leave the API as `{ error: { code, message } }` (`ApiErrorFilter`); 5xx never includes details.
- Query helpers (`eq`, `sql`, ...) are imported from `@cpsdesk/db`, not `drizzle-orm`, so there is one copy.
- Web: semantic colour tokens only (`bg-surface`, `text-ink-muted`, `bg-brand`), defined in `apps/web/src/styles/tokens.css`. Logical properties (`ms-`, `pe-`, `start-`), never `left`/`right`. Never put `dir="ltr"` or `dir="auto"` on a block or table cell: the cell keeps the page direction with `text-start`, and the value goes in an inline isolate, `<bdi>` for names, companies and free text, `<span dir="ltr">` for emails, URLs, phone numbers and IDs. In plain strings (toasts, dialog text) wrap interpolated values with `isolate()` from `shared/lib/bidi`. Inputs: free-text fields take `dir="auto"` (while empty they follow the page, via `styles/base.css`); always-Latin fields (email, password, phone, URL, typed confirm words) take `dir="ltr"` and line up with the reading side in Arabic. Icons and toggles stay on logical sides.
- Every visible string goes in all six locale folders under `apps/web/src/locales/` (ar, de, en, es, fr and it), in the same area file (`<area>.json`, or `<area>-<part>.json` for a big area; each `index.ts` lists them); a test fails if the files or keys differ. Arabic plurals need `_zero/_one/_two/_few/_many/_other`. The sales desk (`features/sales`) is the exception: it is in English only, with its texts in `features/sales/site/sales-strings.json`.
- Small functions, guard clauses, names over comments. Comments explain why, not what.

### UI patterns

- Toasts: the shared `Toaster` sits at the top corner on the reading side (top right in English, top left in Arabic). `toast.success` for completed actions, `toast.warning` for removals, rejections and deletions, `toast.error` for failures; never a plain `toast()`.
- Lists: page with the shared `ListPager`, ten rows a page. On a phone the "Showing x–y of n" line is centred under the centred page buttons; on desktop it sits at the start, the buttons at the end.
- Pickers that choose a person or record use the shared shadcn `Combobox` (select-style trigger, searchable list, an explicit `aria-label`).
- Help for an empty field goes inside it: `FormField`'s `help` reaches the control as its placeholder and stays as a hidden description. Keep it to about 40 characters in all six languages so it fits a phone. `hint` is the line under a control, only for what people need while typing (password rules), text about a value already there, and controls that never look empty.
- Confirmations go through `ConfirmDialog`, with a typed word for permanent actions.
- Text areas come with voice typing: the shared `Textarea` and the forms `LineTextarea` put a mic at the start of the box (`shared/dictation`). It listens in the interface language and is hidden where the browser has no speech engine. Pass `dictation={false}` to leave it off.
- English inside Arabic pages: values start on the reading side like everything else; isolate them inline (`<bdi>`, `<span dir="ltr">`, `isolate()`), never by flipping the cell.
- Page-wide changes (theme, language) go through `runViewTransition` in `shared/theme/view-transition.ts`: a circular reveal from the clicked control for the theme, a short slide from the new reading side for the language. Nothing animates on first load; reduced motion and browsers without view transitions switch at once. Switch motion uses transform and opacity only.

## Tests come with the change

- Vitest unit tests next to the code they cover or under `test/unit`.
- Database and API tests use Testcontainers (`@cpsdesk/db/testing`), never mocks of the database.
- Playwright journeys in `apps/web/e2e` cover both languages, desktop and phone, plus axe WCAG 2.1 AA checks.

## Git

- Conventional, concise commit messages written as an engineer would (`feat(api): ...`, `fix(web): ...`). No AI attribution lines, co-author trailers or "generated with" footers.
- Never push or create a remote repository without the owner's explicit approval.

## Local machine notes (Windows)

- API runs on port 3100 (3000 is used by something else).
- `@swc/core` doesn't load here, so the API builds with tsc, and `apps/api/vitest.config.mts` transpiles with TypeScript to keep decorator metadata.
- MinIO images can't be pulled; compose uses SeaweedFS for S3.
- Vite listens on `localhost` (IPv6); use `localhost`, not `127.0.0.1`, when curling it.
