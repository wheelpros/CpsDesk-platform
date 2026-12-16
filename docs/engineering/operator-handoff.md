# Operator handoff exercise

A second engineer can use this exercise to verify agency isolation and route a failure without access to a deployed site. The [workflow register](workflow-ownership.md) names the primary maintainer. Start from the [portal guide](portal-workflows.md) if the reported symptom is different.

## Reproduce a missing menu badge

**Scenario.** An Admin in one agency loses Messages after a Director updates permissions. Another agency reports the same symptom. Decide whether the change crossed agencies, the browser retained an earlier answer or the behavior is expected.

Use a fresh checkout of the revision under review, Node 22, pnpm 12.23.0 and a local Docker engine. Use synthetic Testcontainers fixtures. Do not copy deployment environment files. The API tests create and migrate disposable databases. No persistent Compose stack is needed.

Run from the repository root, stopping on the first failure.

```sh
git rev-parse HEAD
pnpm install --frozen-lockfile
pnpm turbo run build --filter=@cpsdesk/api...
pnpm --filter @cpsdesk/api exec vitest run --maxWorkers=2 test/api/platform/shell.test.ts test/api/isolation/permissions.test.ts
pnpm --filter @cpsdesk/web exec vitest run src/app/query-client.test.ts
```

| Observation | Interpretation and next action |
| --- | --- |
| Docker cannot start the fixture or the build fails | Record the failed prerequisite. The behavior remains untested. Check the pinned tools and local Docker availability before rerunning. |
| Only Acme loses the Messages key and reset restores it | Expected for the Acme denial. A zero badge would mean access remains. Check the separate role and person audit assertions for both agencies. |
| Beta also loses access or its history changes unexpectedly | Hold the release. Route privately to the primary maintainer under Staff permissions and Agency selection and sign-in. Preserve the failed test name and revision. |
| The API cases pass but the previous account's data persists in a browser test | Route to the same maintainer with the failing cache transition. Include whether it followed sign-in, expiry or changed access. Avoid global cache flushes. |
| The suite passes but the reported issue remains | Record what the fixture did not reproduce. Request a sanitized sequence of roles and actions. Leave the incident open until the original behavior is explained. |

## Release exception

For a release concern, compare the tested revision with CI and CodeQL, the immutable API and web digests, previous retrievable pair and configuration record. Check [deployment routing](../../README.md#deployment) and [database guidance](database-standards.md). Hold if a digest differs, a backup cannot be restored, audit continuity is uncertain or migration compatibility is unknown. Record the gap for the maintainer and release owner. A local pass does not authorize a release.

For an MCP exception, run `pnpm test:mcp-readiness` to check the offline evaluator and consult the [rollout evidence guide](mcp-rollout.md). Fixture success does not verify a live host. Avoid changes to flags, clients and scopes.

## Independent read-through

Ask a second engineer to run the commands without coaching and explain the Acme and Beta outcomes. Then give them the hypothetical result “Beta lost access after an Acme-only denial.” They should identify the hold condition, find the named maintainer and prepare a private handoff. Do not create a real incident for the exercise.

Record the following in the review. Leave the exercise pending until that engineer supplies the result.

- Reviewer, UTC date, tested revision and tool versions
- Commands run, pass and failure counts, skipped steps and first unclear instruction
- Expected and observed outcomes by synthetic agency
- Hold or continue decision, reason, maintainer and next verification
- Reviewer confirmation or unresolved questions
