# Keep tenant queries with their owning repositories

**Status** Merged in [PR #48](https://github.com/wheelpros/CpsDesk-platform/pull/48) at `1f7e765`. See [workflow ownership](../workflow-ownership.md) for exceptions.

## Context

A repository opens an agency transaction and may delegate several reads or writes. Searching for `withTenant` alone misses helpers that receive an existing `TenantTx`. At the PR #47 baseline, ten helpers outside the repository naming convention contained 24 direct database calls. Three services also imported invitation durations from the module that writes invitations.

## Decision

Keep a helper that executes database operations beside its feature and give it the `.repository.ts` suffix. The caller still controls the transaction. Pass its transaction through to the helper. Keep the authorization decision, lock order, audit write, error handling and response shape intact. A query helper can remain a function. It needs no Nest provider of its own.

Keep pure policy independent of database code. For example, [invitation lifetimes](../../../apps/api/src/core/auth/account-tokens/invitation/invitation-lifetimes.ts) supply the existing durations to both the service that describes the invitation and the repository that records it. The [issuance helper](../../../apps/api/src/core/auth/account-tokens/invitation/issue-invitation.repository.ts) runs inside the client or staff transaction. The separate first-Director invitation flow keeps its existing behavior.

## Alternatives and consequences

- A central data module would obscure the feature that owns a change and increase cross-module dependencies. These helpers have local owners.
- Opening a transaction per helper would change atomicity and lock lifetimes. For example, [client creation](../../../apps/api/src/modules/clients/invitations/client-invites.repository.ts) creates the account, owner, invitation and audit event together.
- Keeping arbitrary helper filenames would depend on reviewers following every callback. The suffix makes those callbacks easier to locate. Imports must move with the helper.
- A separate service would add a network call and an independent failure boundary. No measured workload or separate operational owner justifies it here.

## Verification and limits

[ESLint](../../../eslint.config.js) checks the conventional direct calls on `tx`, `db` and `this.db` in API source outside repository files. A receiver name is a heuristic. Aliased receivers, indirect queries, computed properties and unrelated objects with these names require human review. Passing a transaction into a callback alone is allowed. The lint check cannot establish tenant isolation.

Review the [ownership map](../module-boundaries.md) and the full diff. Confirm that each caller still passes the same transaction, compare the query bodies, build the API, check types and run the affected domain and two-agency suites. For a policy extraction compare exported values and delivery behavior as well.

## Revisit and rollback

Revisit this decision if a new query style evades the check, the rule causes false positives, or several unrelated domains need the same transaction. Prefer a type-aware rule if the naming heuristic stops being reliable.

To restore an older layout, revert the lint change before restoring earlier helper filenames. Revert each rename with its import changes. Revert the invitation rename before undoing the duration extraction. The test improvements can remain. No schema change is required.
