# MCP rollout evidence review

**Operational status · 7B–7H pending.** Keep the pilot off. No signed decision or live observation is supplied here. Follow the [readiness review](mcp-phase-7.md) for release blockers and rollback. This offline comparison only reads sanitized JSON.

```sh
node scripts/mcp-readiness.mjs rollout reviewed-plan.json < completed-stages.json
```

Use an independent plan with the exact 40-character lowercase Git `revision`, a `fallback` object with previous API and web image digests (`api` and `web`), and an ordered `stages` array. Each item has `stage`, a unique opaque `decision` reference and a reviewed fleet `manifest` in the [7A format](../../scripts/fixtures/mcp-manifest.json). Supply exactly the completed prefix under review, starting at 7B.

Input is an ordered JSON array with a record per planned item. Each has `stage`, `revision`, `decision`, `start`, `end`, `checks` and the listed stage fields. Use UTC timestamps including milliseconds and Z. Completed windows must be chronological and disjoint. Each named check must be explicitly true and traceable to a reviewed source. Keep source material, people, tokens and sensitive identifiers outside the input. See [synthetic cases](../../scripts/mcp-rollout.test.mjs) for the exact shapes.

Exit 0 compares only the submitted stages. Exit 1 identifies discrepancies. Exit 2 rejects incomplete or malformed evidence. Neither the tool nor an example signs a record, verifies its origin or authorizes the next stage. Reviewers must check the referenced decisions, scope, validity, actual samples and exceptions independently.

## 7B · Preparation

DevOps and the DBA reconcile the observed `release` with both flags disabled and the tested `fallback` pair with the reviewed prior images. Record `backupAt` and `restoredAt` for a backup and isolated recovery exercise within the window. Include a representative peak and a full job cycle.

Checks are `scope edge schema redis clocks alerts peak jobs recovery replay onCall`. Verify recovery objectives and reconciliation of later revocations and consumed refresh tokens. Hold on missing proof, drift or failed alerts. Undo only separately approved preparation changes.
