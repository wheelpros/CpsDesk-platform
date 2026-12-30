# Critical workflow ownership

**Primary maintainer for every workflow below** is [@mahmoud-abo-al-ela](https://github.com/mahmoud-abo-al-ela). Send a sanitized exception report to this maintainer for triage, coordination and verification. The maintainer keeps the guides and regression cases current. This assignment does not grant deployment rights or substitute for security, privacy or release approvals.

## Where to start

The first eight workflows correspond to the [critical workflow test matrix](test-coverage-matrix.md). Use the first failing boundary to select a check. If several rows apply, keep one incident and include the other affected workflows.

| Workflow | First check | When to stop and escalate |
| --- | --- | --- |
| Agency selection and sign-in | Compare the host and session using [two-agency authentication tests](../../apps/api/test/api/isolation/auth.test.ts). | An agency accepts another agency's session or discloses whether its records exist. |
| Staff permissions | Check the next API response after a change, then the browser cache. See [menu permissions](decisions/0005-menu-permissions.md). | A revoked action succeeds or private answers survive a change of account. |
| Forms and client records | Compare the [reviewed form version and submitted answers](../../apps/api/test/api/forms/forms-lifecycle.test.ts) with the intended client. | A rejected action publishes, sends mail or moves another client's data. |
| Contract signing | Check [who may do what in each state](../../apps/api/src/modules/contracts/contract-rules.ts) and the [signing cases](../../apps/api/test/api/contracts) before the page. | A signed text changes, a side signs twice, or a client reads a draft or a contract that was taken back. |
| File sharing | Check [recipient visibility and revocation](../../apps/api/test/api/library/library-sharing.test.ts) before inspecting storage. | A revoked share still opens or an upload leaves an untracked object. |
| Project delivery | Compare [phase assignments](../../apps/api/test/api/projects/phase-assignments.test.ts) with current membership and individual history. | A hidden phase opens or a save overwrites another person's progress. |
| Notifications | Compare the expected audience with [delivery records](../../apps/api/test/api/notifications/delivery.test.ts) before considering a retry. | An unintended recipient receives data or a retry could duplicate a delivery. |
| OAuth and MCP | Check [lifecycle tests](../../apps/api/test/api/isolation/mcp-lifecycle.test.ts) and the [release gates](mcp-phase-7.md). | Revocation fails, an unapproved capability appears or issuer and host disagree. |
| Language, keyboard and layout | Follow the [accessibility guide](accessibility-and-localization.md) using the same role and viewport. | A keyboard user cannot finish a task, an error is hidden or a translated control cannot be reached. |
| Content and inquiries | Check [approval rounds](../../apps/api/test/api/content/approval.test.ts) and [public inquiry fields](../../apps/api/test/api/inquiries/inquiries-public.test.ts). | A changed post inherits approval or a public reply exposes staff fields. |
| Meetings and messaging | Check [competing bookings](../../apps/api/test/api/meetings/booking-requests.test.ts) and [chat visibility](../../apps/api/test/api/messages/chat-list.test.ts). | A slot is booked twice or someone outside the conversation sees messages. |
| Reporting and tracking | Compare [report visibility](../../apps/api/test/api/isolation/reports.test.ts) and [audit events](../../apps/api/test/api/isolation/audit.test.ts) by agency. | A committed event is missing or a report crosses an agency boundary. |
| Builds, deployments and recovery | Match the revision to the [CI run](../../.github/workflows/ci.yml), image evidence and [deployment checks](../../README.md#deployment). | An image cannot be traced or retrieved, migration compatibility is unknown or restore evidence is missing. |

## Exceptions

Keep a suspected data disclosure in the approved private incident channel. Record UTC time, revision, workflow, expected behavior, observed behavior and a synthetic reproduction. Omit customer identifiers, raw logs, session material and private links. Preserve evidence and pause the affected release.

If the primary is unavailable, ask the repository administrators to designate a substitute and record the handoff. A permanent deputy has not been assigned. Record who accepted the exception, the next check and the resolution. Update this register alongside any new workflow in the test matrix.
