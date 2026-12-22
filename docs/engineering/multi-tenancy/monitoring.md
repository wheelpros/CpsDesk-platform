# Monitoring plan

What exists in Grafana Cloud, read on 16 December 2026, and what to add. Nothing was changed. Notification delivery stays paused.

## Today

- Folder **CpsDesk Demo** with two dashboards: _Demo · Availability_ and _Shared host_.
- Two public checks, on the demo's home page and its `/api/health`. The host sends CPU, memory and disk figures as `cpsdesk-shared-01`.
- Eleven alert rules, all paused. The default contact point is `empty`.
- 87 active series. The account is on a trial that ends in 14 days. After that it must fall back to the Free plan, never to a paid one. Confirm the Free allowance for public checks in the account before adding any.

**Gap:** the API check passes while the database is down if it looks only at the status. Point it at `/api/health/ready` once that is deployed.

## Target: five folders

| Folder                              | Contents                                                                                | Source                                |
| ----------------------------------- | --------------------------------------------------------------------------------------- | ------------------------------------- |
| Shared Infrastructure               | Host CPU, memory and disk, certificate days left, proxy errors. Move _Shared host_ here | Host figures, checks                  |
| Demo                                | Present availability dashboard                                                          | Checks                                |
| Production                          | Home page, `/api/health/ready`, duration                                                | Checks                                |
| Agencies                            | One dashboard with an **agency** selector: up or down, duration, right agency answering | One check per agency on `/api/agency` |
| Future Central Management Dashboard | Empty, with a note on what it will hold                                                 | None yet                              |

## Agency checks

- Each check calls `/api/agency` on the agency's own address, such as `https://<portal-address>/api/agency`, and requires 200 and the agency's own `"subdomain"` in the body. That catches a wrong route as well as an outage.
- The selector reads the `agency` label, whose only values are subdomains. No names, emails, people or ids go into labels, so a new agency adds only its own check's few series.
- One probe location and a five-minute interval keep usage low. If the Free allowance runs out, check a sample and rely on the production check for the rest, since all agencies share one application.
- Adding a check stays a manual step after `create` until the owner approves an access token for it. A suspended or archived agency's check is turned off first, so it doesn't count as an outage.

## Alerts to prepare, paused

| Alert                  | When                                                       |
| ---------------------- | ---------------------------------------------------------- |
| Production not ready   | `/api/health/ready` fails for 10 minutes                   |
| Agency answers wrongly | Its check fails for 15 minutes while production is healthy |
| Wildcard certificate   | Fewer than 21 days left                                    |
| Backup missing         | No new off-server backup for 26 hours, once those exist    |

## Log events to count

The API writes one JSON line per event, with an `event` field and, where it helps, the agency's subdomain. No email address, name or IP address goes into them.

| `event`                                    | Means                                            | Alert when                       |
| ------------------------------------------ | ------------------------------------------------ | -------------------------------- |
| `sign_in_failed`                           | A wrong email or password                        | More than 50 in 10 minutes       |
| `sign_in_blocked`                          | Someone reached the limit for wrong passwords    | More than 5 in 10 minutes        |
| `email_delayed`                            | The mail server didn't take an email yet         | More than 5 in 10 minutes        |
| `email_undelivered`                        | An email was given up                            | Any                              |
| `api_request_failed`, `mcp_request_failed` | A request ended in a server error                | More than 5 in 10 minutes        |
| `owner_login_exposed`                      | The API was started with the owner's login       | Any                              |

Counting them needs the containers' logs in Grafana (Loki), which isn't set up yet.
