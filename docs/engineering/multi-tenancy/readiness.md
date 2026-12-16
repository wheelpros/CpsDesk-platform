# Readiness

State on 16 December 2026, evening. The code was merged in [PR 47](https://github.com/wheelpros/CpsDesk-platform/pull/47).

**The first agency is live** at `wzone.cpsdesk.com`. New agencies get their own server and domain, so wildcard routing is no longer needed. The main gap is an automatic backup outside the server.

## Where each part stands

| Part                                            | State                                                                                                   |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Agency names, creation, lifecycle and hardening | Live                                                                                                    |
| Production release                              | Done, rehearsed first on a restored copy of the database. Migrations run to 0062. `TRUST_PROXY` is set  |
| First agency                                    | Opened with `create`. The Director accepted the invitation and signed in                                |
| Addresses and certificates                      | Live on `cpsdesk.com`, listed in [infrastructure](infrastructure.md#1-live-addresses)                   |
| Portal move                                     | [Closed](portal-move.md). The old agency is archived, with its data kept                                |
| Wildcard routing                                | Rehearsed locally, then dropped                                                                         |
| Backups                                         | Nightly database copies on the same server, and Hostinger's weekly server copies. Nothing else off-site |
| Monitoring                                      | [Planned](monitoring.md). Coolify alerts are off and the Grafana rules are paused                       |
| Management dashboard                            | Boundaries written up, not built                                                                        |

## Checked on the live agency

- The home page, `/api/agency` and `/api/health/ready` answer with a valid certificate.
- An uploaded file was saved, listed after a reload and opened again.
- The invitation email arrived with the right address and sender.

Not checked there: every module, all six languages, a full restore that includes the file store, and certificate renewal.

## Checks run before the merge

| Check                                 | Result                                                 |
| ------------------------------------- | ------------------------------------------------------ |
| Database suite                        | 81 of 81 passed                                        |
| Web suite                             | 423 of 423 passed                                      |
| API suite                             | 1,376 passed, 1 skipped (the opt-in MCP capacity test) |
| Type check, lint of the source, build | Passed                                                 |
| Wildcard routing rehearsal            | Every host reached the right service                   |

An earlier run of all suites in parallel failed because the database containers started too slowly. The suites were then run one at a time. Later changes are covered by the checks on each pull request.

## Next

1. Set up automatic backups outside the server for the database and the file store, and prove a restore.
2. Turn on alerts for failed deployments, failed backups and outages.
3. Install the server's updates and review what it exposes to the internet.
4. Write the checklist for opening an agency on its own server.

## Decisions still needed

- How long an archived agency's data is kept.
- Where off-server backups are stored.
- Approval for each live step above.
