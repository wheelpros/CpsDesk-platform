# Readiness

State on 16 December 2026. Merged in [PR 47](https://github.com/wheelpros/CpsDesk-platform/pull/47).

**The code is merged. The live platform is not ready for agency subdomains.** Production runs an older release, has no wildcard route or certificate, and has no backup outside its own server.

## Where each part stands

| Part                                            | State                                                    |
| ----------------------------------------------- | -------------------------------------------------------- |
| Agency names, creation, lifecycle and hardening | Built and tested locally                                 |
| Wildcard routing                                | Rehearsed locally with the proxy version the server uses |
| DNS on Cloudflare                               | Done, every site checked                                 |
| Wildcard certificate and live routes            | Written up, not applied                                  |
| Production release, off-server backup           | Not started                                              |
| Portal move                                     | Runbook written, not rehearsed                           |
| Monitoring                                      | Planned, nothing changed in Grafana                      |
| Management dashboard                            | Boundaries written up, not built                         |

## Checks run

| Check                                          | Result                                                 |
| ---------------------------------------------- | ------------------------------------------------------ |
| Database suite                                 | 81 of 81 passed                                        |
| Web suite                                      | 423 of 423 passed                                      |
| API suite                                      | 1,376 passed, 1 skipped (the opt-in MCP capacity test) |
| Type check, lint of the source, build          | Passed                                                 |
| Wildcard routing rehearsal                     | Every host reached the right service                   |
| Browser journeys (Playwright)                  | Not run                                                |
| Two agencies on real subdomains with TLS       | Not run, needs the isolated stack                      |
| Six languages on two agencies                  | Not run. The language files are checked for parity     |
| Certificate renewal, restore, portal rehearsal | Not run, each needs approval                           |

An earlier run of all suites in parallel failed because the database containers started too slowly. The suites were then run one at a time. The repository-wide lint and format checks also report files under `.worktrees` and `.impeccable`, which this work doesn't touch.

## Before the first agency goes live

1. Review and merge the branch. Done in PR 47.
2. Set up an off-server backup and prove a restore.
3. Prove the wildcard on an isolated stack with `agency1` and `agency2`.
4. Release production and set `TRUST_PROXY` to the proxy's real network.
5. Add the production wildcard, then open the first agency with the command.

## Decisions still needed

- How long an archived agency's data is kept.
- Where off-server backups are stored.
- Approval for each live step above.
