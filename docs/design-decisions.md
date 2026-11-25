# Design decisions

The new app keeps the original portal's look. Its colours, type and component sizes are the tokens in `apps/web/src/styles.css`. This note lists every place where the original pages disagreed with each other, which value was kept, and anything added that the original never had.

## Tokens taken from the original portal

| Token                   | Value                                              | Where it came from                                      |
| ----------------------- | -------------------------------------------------- | ------------------------------------------------------- |
| `canvas`                | `#f6f7fb`                                          | page background of the sign-in family                   |
| `surface`               | `#ffffff`                                          | cards, sidebar, top bar                                 |
| `ink`                   | `#101828`                                          | `--text` in every page's `:root`                        |
| `ink-muted`             | `#667085`                                          | `--muted`                                               |
| `line`                  | `#eaecf0`                                          | `--line`                                                |
| `field` / `field-line`  | `#f1f3f6` / `#dfe3ea`                              | input fill and border                                   |
| `brand` / `brand-hover` | `#1b1e3a` / `#262b52`                              | `--nav-active`, every primary button                    |
| `brand-soft`            | `#eeeef7`                                          | role pill and secondary button fill                     |
| `accent`                | `#c9000b`                                          | the original `--brand` (sign-out, highlights)           |
| `danger` / `success`    | `#c9000b` / `#067647`                              | form status lines                                       |
| `*-soft` / `warn`       | `#e8faef`, `#fff3e5` / `#b54708`                   | Approved and Pending pills (`.badge` in clients pages)  |
| `avatar` / `avatar-ink` | `#dce3ff` / `#3745a4`                              | the initial shown when someone has no photo             |
| `on-solid`              | `#ffffff` (dark: `#0f1117`)                        | text on solid success and danger buttons                |
| Font                    | Arial, Segoe UI, Tahoma                            | every page                                              |
| Radii                   | 12px control, 10px nav item, 16px panel, 24px card | inputs and buttons, sidebar links, `.box`, sign-in card |
| Card shadow             | `0 14px 35px rgb(0 0 0 / .08)`                     | sign-in card                                            |
| Sign-in controls        | 54px fields, 56px button, 420px card               | admin login, forgot, reset and join pages               |
| Log In / Register page  | `#f6f6f6` page, `#eef0f3` / `#5f6875` tabs, 560px  | `login.html`                                            |

## Inconsistencies cleaned up

- **Two sign-in pages.** The original had one for clients (`login.html`) and one for staff (`admin-login.html`). The new app has one users table, so there is one sign-in page for everyone.
- **Two sign-in styles.** `login.html` puts the form straight on the page (560px wide, 8px field and 10px button radii, icons inside the fields, a shadow under the button, `#f6f6f6` background). The forgot, reset and join pages share a white 420px card with 12px radii on `#f6f7fb`. Both are kept as they were: Log In and Register use the plain page (`PlainAuthLayout`), the other signed-out pages use the card (`AuthLayout`).
- **Log In page text.** The "New to the platform? Sign Up" link went to the staff login page; it now opens the Register tab. The switch prompt and copyright line used `#8b95a1` and `#98a1ad` (2.8:1 and 2.4:1 on `#f6f6f6`); they use `ink-muted` (4.6:1). The field icons keep `#98a1ad` because they are decoration. The emoji icons (✉, 🔒) are drawn as line icons, so they look the same on every system.
- **Page background.** `#f6f7fb` on signed-out pages and `#f6f7f9` on app pages; `#f6f7fb` is kept for both (the difference isn't visible).
- **Heading size.** Admin login used the browser default (32px); forgot, reset and join used 24px. 24px is kept.
- **Footer text colour.** The copyright line used `#98a1ad`, which is 2.6:1 on white and fails WCAG AA. It now uses `ink-muted` (5:1). Size, weight and capitals are unchanged.
- **Password hint colour.** `#98a2b3` (2.5:1) became `ink-muted` for the same reason.
- **Log In / Register tabs.** Kept exactly: `#5f6875` on the `#eef0f3` track is 4.9:1 and passes.
- **Login slideshow.** As `login.html`: on a desktop the slides fill the start-side half of the screen (sticky, cover-cropped, a dark fade under a 28px caption, dots with the current one 26px wide, a crossfade every 6 seconds). On a phone (900px and narrower) the slide is the whole first screen with a white Log In button; the form opens behind it and an arrow goes back. Added for WCAG 2.2.2: a pause button, and no movement while pointed at, focused, or when reduced motion is preferred. Until uploads exist the slides are three mock illustrations listed in `login-slides.ts`.
- **Log In / Register follow the dark theme.** The original page had no dark version. Like every other page, they now follow the device's setting: on a dark screen the plain page, the tab track and the form use the dark tokens and the agency's dark logo; the slideshow keeps its white caption over the image's dark fade.
- **Register tab.** The original asked people to tick "I agree to the Terms and Privacy Policy", but both links went nowhere. The tick box is left out until an agency can set those pages. A second request for an address that already has an account, or an open request, no longer says "Email already exists": the answer is the same as for a new address.
- **Status messages.** Some pages showed "Please wait..." in the status line as well as on the button. Only the button changes now, so the status line holds results only.

## Added, within the same look

- Right-to-left layout for Arabic. Every layout uses logical properties, so the password toggle and the "Forgot password?" link sit on the reading end.
- A dark theme derived from the same roles (`prefers-color-scheme: dark`).
- Per-agency brand colour and logo. The agency picks one colour; `@cpsdesk/theme` derives the hover, tint, focus ring and button text for both themes, and darkens or lightens it (keeping its hue) until text on it and in it passes WCAG AA. With no colour set, the original navy applies.
- A language switch at the top of every signed-out page.
- Arabic text is set in IBM Plex Sans Arabic (self-hosted, 400/500/700); Latin words on Arabic pages use its Latin glyphs so the scripts match. English keeps Arial.
- Toasts sit at the top corner on the reading side (top right in English, top left in Arabic) and are coloured by kind: success for completed actions, warning for removals, rejections and deletions, error for failures.
- Lists page ten rows at a time with one shared pager. On a phone the "Showing x–y of n" line is centred under the centred page buttons; on desktop it sits at the start, the buttons at the end.
- Pickers that choose a person or record are one searchable combobox with a select-style trigger and an explicit label.
- Confirmations use one dialog; permanent actions ask for a typed word.
- The Files page replaces the original's three stacked panels: one search box, a row of matching drop-downs (folder, type, status, client, sort) and a grid or list. On a phone one line holds search, a filter icon and the view, and the filters open as a pop-up. Folders are a searchable picker, so the page is the same with five or five hundred.
- The original's second Files password is gone: the API enforces privacy on every request, downloads included (they skipped the password before).
- Each type of file has its own hue (`--kind-*`), for fills and icons only.

## Open question

The field border (`#dfe3ea` on white, 1.3:1) is below the 3:1 that WCAG 1.4.11 asks for on input boundaries. It is kept as it was, because changing it is a visible change. `#8a93a6` would pass if you want it fixed.
