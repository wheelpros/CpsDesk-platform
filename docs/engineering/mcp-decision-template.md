# MCP release decision and observation record

**UNSIGNED · HOLD** — copy one blank record per decision into the approved evidence system. Keep completed records outside this repository. A review reference identifies one signed record. A copied template, a test result and the ability to push code confer no signing authority.

## Decision

| Required field                                                | Record  |
| ------------------------------------------------------------- | ------- |
| Decision ID, stage, UTC and environment                       | Pending |
| Requested action, revision, API and web digests               | Pending |
| Previous compatible digests and recovery evidence             | Pending |
| Reviewed configuration reference, schema and store versions   | Pending |
| Approved agency aliases, enrollment boundary and control      | Pending |
| Client surface, static or CIMD mode and reviewed identity     | Pending |
| Accountable lead and approving roles                          | Pending |
| Approver identity and signed decision reference for each role | Pending |
| Effective time, expiry and next review                        | Pending |
| Stop authority, containment path and rollback owner           | Pending |
| Exceptions, residual risks, owner and review date             | Pending |
| Disposition and exact scope                                   | HOLD    |

## Supporting evidence

Use [the stage checks](mcp-rollout.md) and attach a reference for **each** prerequisite and result. Keep only sanitized aliases and aggregates in the offline comparison. Record actual UTC times, signed source references and any exclusions. Do not put raw requests, user identities, credentials or secret references containing sensitive values in review exports.

| Check   | Expected | Observed | Source and collection window | Reviewer | Disposition |
| ------- | -------- | -------- | ---------------------------- | -------- | ----------- |
| Pending | —        | —        | —                            | —        | HOLD        |

For 7C attach the four signed gates and a distinct deployment decision. For 7D attach gate 5, Director, roster, client and vendor evidence. For 7E attach the independent mode and host decisions or explicit static deferral. For 7G attach gate 6 for every addition. For 7H attach the final scope, previous decisions, on-call acceptance and separate production authorization.

## Observation log

Repeat per agency and full UTC day. Attach the measured release, start and end, source query reference, sample definitions and data quality check. Fill missing data as missing. Zero is a measurement.

| UTC date | Alias | Peak | Reads / successful | MCP requests | Unexpected errors / throttles | Security violations / audit gaps | Paired baseline / mixed p95 (µs) |
| -------- | ----- | ---- | ------------------ | ------------ | ----------------------------- | -------------------------------- | -------------------------------- |
| Pending  | —     | —    | —                  | —            | —                             | —                                | —                                |

Record failed and missing windows alongside passes. Link the support and incident history, alert receipt, recovery and rollback results. Document any interruption, recovery decision and restart of the observation period. Record the next shift’s acknowledgment and escalation path before closure.
