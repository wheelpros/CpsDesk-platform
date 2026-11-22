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
| Font                    | Arial, Segoe UI, Tahoma                            | every page                                              |
| Radii                   | 12px control, 10px nav item, 16px panel, 24px card | inputs and buttons, sidebar links, `.box`, sign-in card |
| Card shadow             | `0 14px 35px rgb(0 0 0 / .08)`                     | sign-in card                                            |
| Sign-in controls        | 54px fields, 56px button, 420px card               | admin login, forgot, reset and join pages               |

## Inconsistencies cleaned up

- **Two sign-in pages.** The original had one for clients (`login.html`) and one for staff (`admin-login.html`). The new app has one users table, so there is one sign-in page for everyone.
- **Two sign-in styles.** `login.html` put the form straight on the page (560px wide, 8px and 10px radii, icons inside the fields, a shadow under the button, `#f6f6f6` background). The other five signed-out pages share a white 420px card with 12px radii on `#f6f7fb`. The card is used everywhere.
- **Page background.** `#f6f7fb` on signed-out pages and `#f6f7f9` on app pages; `#f6f7fb` is kept for both (the difference isn't visible).
- **Heading size.** Admin login used the browser default (32px); forgot, reset and join used 24px. 24px is kept.
- **Footer text colour.** The copyright line used `#98a1ad`, which is 2.6:1 on white and fails WCAG AA. It now uses `ink-muted` (5:1). Size, weight and capitals are unchanged.
- **Password hint colour.** `#98a2b3` (2.5:1) became `ink-muted` for the same reason.
- **Sign in / Register tabs.** Grey labels on the `#eef0f3` track measured 4.5:1 or just under. The track now uses the page background with a hairline border, which keeps the look and passes.
- **Register tab.** The original asked people to tick "I agree to the Terms and Privacy Policy", but both links went nowhere. The tick box is left out until an agency can set those pages. A second request for an address that already has an account, or an open request, no longer says "Email already exists": the answer is the same as for a new address.
- **Status messages.** Some pages showed "Please wait..." in the status line as well as on the button. Only the button changes now, so the status line holds results only.

## Added, within the same look

- Right-to-left layout for Arabic. Every layout uses logical properties, so the password toggle and the "Forgot password?" link sit on the reading end.
- A dark theme derived from the same roles (`prefers-color-scheme: dark`).
- Per-agency brand colour and logo. The agency picks one colour; `@cpsdesk/theme` derives the hover, tint, focus ring and button text for both themes, and darkens or lightens it (keeping its hue) until text on it and in it passes WCAG AA. With no colour set, the original navy applies.
- A language switch at the top of every signed-out page.

## Open question

The field border (`#dfe3ea` on white, 1.3:1) is below the 3:1 that WCAG 1.4.11 asks for on input boundaries. It is kept as it was, because changing it is a visible change. `#8a93a6` would pass if you want it fixed.
