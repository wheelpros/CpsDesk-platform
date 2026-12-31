# Security and tenant isolation

Review of the code on `feat/agency-subdomains`, 16 December 2026. It covers the code and its tests. It isn't a penetration test, and the live sites don't run this code yet.

| Risk                                  | Protection                                                                                                    | Proof                                                                                       |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| One agency reads another's data       | The agency comes from the host only, and PostgreSQL enforces it underneath                                    | `packages/db/test/rls.test.ts`, `apps/api/test/api/isolation/`                              |
| A session used on another agency      | Host-only `__Host-` cookie, and the token is looked up inside the host's agency                               | `isolation/platform.test.ts`, `host-cookie.test.ts`                                         |
| A stolen or guessed password | A second code before any session exists, ten wrong tries per account, single-use codes | `auth/two-step/`, `auth/sign-in-throttle.test.ts` |
| A sibling subdomain writes to another | Exact Origin check. Subdomains count as the same site, so SameSite alone isn't enough                         | `auth/auth.test.ts`                                                                         |
| An invitation used on another agency  | Tokens are looked up inside the agency                                                                        | `platform/agencies/open-agency.test.ts`                                                     |
| Redirect to an arbitrary site         | Google has one fixed callback and returns only to an existing agency. Page redirects accept in-app paths only | `auth/google.test.ts`                                                                       |
| Old address leads to someone else     | A name never passes to another agency, enforced in the database. The new address comes from that history only | `packages/db/test/agency-names.test.ts`, `platform/agencies/lifecycle.test.ts`              |
| A name that imitates the platform     | Reserved names, lookalike digits, anything containing `cpsdesk`, and `xn--` names are refused                 | `unit/subdomain-policy.test.ts`                                                             |
| Access after suspension               | The address answers 404, queued mail and reminders stop, open streams end                                     | `platform/agencies/lifecycle.test.ts`, `messages/digest.test.ts`, `reports/notices.test.ts` |
| Forged client address or host         | Only named proxies are believed, and the visitor's address is the one the proxy saw                           | `unit/core/trusted-proxies.test.ts`                                                         |
| An agency user gains platform power   | No role or endpoint reaches the platform commands. They need the owner's database login                       | `rls.test.ts`, `agency-names.test.ts`                                                       |

## Two-step methods

Everyone may use an authenticator app, which the set-up page recommends, or a code by email. The Director may only use the app. The rule is `TwoStepMethods` in `core/auth/two-step/two-step-methods.ts`; set-up, emailing a code, changing method and every code check ask it.

- **An email code is weaker than the app.** A password reset reaches the same inbox, so whoever reads the inbox can pass both steps. That is why the app is recommended, and why the Director can't choose email.
- **The sales desk uses email codes alone**, its Director included, which the owner chose on 31 December 2026. It keeps demo requests, not an agency's work. Whoever reads its Director's inbox can sign in, so protect that mailbox with a strong password and its own second step.
- **Becoming the Director ends email codes.** The role is read on every request, so an emailed code, a sign-in that was waiting for one and a trusted browser all stop working. The next sign-in sets the app up, which also ends the trust other browsers had. Sessions that were already open last until they end or are signed out.
- **That set-up asks for the password only**, as a first set-up and a reset do, so nobody is locked out. Nothing in the portal hands the Director's role over today. A hand-over, if one is built, should have the new Director set the app up first.

## Left open

- **A code typed into a fake page.** An app or email code can be passed on by a site that imitates the portal within its short life. Passkeys would close this.
- **Owner database login in the API container.** Anyone who takes over the API process could read it. Keep it out of the container's environment and pass it to each migration or command. This is a release step; the API logs `owner_login_exposed` at start while it is still there.
- **An unused old name can be recognised.** `/api/agency/moved` tells a visitor who knows a former name what the new one is. That is its purpose, and it shows nothing else.
- **Lost emails.** A failed email is tried again for about 70 minutes, then given up and logged as `email_undelivered`. An invitation that didn't go out is marked in the staff, client and team lists. `create` reports a refused invitation and can be repeated.
- **Suspension and streams.** An open stream can live for up to 30 seconds after suspension.
- **MCP** is unchanged: same scope, same agency list.
