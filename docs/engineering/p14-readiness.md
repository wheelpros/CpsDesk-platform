# P14 candidate evidence and decision

**Hold promotion.** This engineering assessment covers only `dfa6d448b878e520b69522ce7b17e46605e09fb2`, the P12 merge. Product, engineering and release decisions are pending. **Rollback owner** is [@mahmoud-abo-al-ela](https://github.com/mahmoud-abo-al-ela), assigned by the owner for this review. The assignment does not authorize changes to any environment.

The [baseline comparison](regression-baseline.md) uses the pre-P1 revision. P13 documentation and the new P14 review tooling are outside the candidate. Evaluate any subsequent merge under its own SHA. The [review procedure](candidate-review.md) describes how to repeat the checks.

## Build evidence

- Candidate [CI](https://github.com/wheelpros/CpsDesk-platform/actions/runs/49833955710) and [CodeQL](https://github.com/wheelpros/CpsDesk-platform/actions/runs/49833955736) are main push runs. All ten CI jobs and the CodeQL analysis job passed for this exact SHA. The offline checker matched both exports. These are job-level results. Individual test exclusions were not independently verified.
- The image jobs build API and web locally on runners. Trivy checks high and critical findings and ignores unfixed vulnerabilities. A passing job cannot establish a vulnerability-free image or the identity of an externally built image.
- Tested immutable registry digests, active configuration fingerprint, actual running replicas and retained image pair are unverified. Do not substitute the Git SHA for these values.

## Local retest

The candidate used Node 22.24.0, pnpm 12.23.0, locked dependencies and synthetic fixtures. The API and dependencies built successfully. The commands below use Bash and local Docker. The first four groups exercise candidate code. Run the candidate's script tests before adding the P14 scripts.

| Group | Result | Scope |
| --- | --- | --- |
| API | 615 passed | Unit tests, seven isolation suites and shell counts |
| Database | 24 passed | Audit events, restore into another database and row-level security |
| Web | 445 passed | Vitest, including client caching, localization and access state |
| Scripts | 45 passed | Docker context, artifact comparison and offline MCP checks |
| Playwright | 19 passed, 1 failed initially. All 20 passed on repeat. | Permissions, language switching and skip navigation in desktop and phone Chromium |

```sh
pnpm --filter @cpsdesk/api exec vitest run --maxWorkers=2 test/unit test/api/isolation/{auth,permissions,forms,library,projects,notifications,mcp-protocol}.test.ts test/api/platform/shell.test.ts
pnpm --filter @cpsdesk/db exec vitest run --maxWorkers=2 test/audit-events.test.ts test/audit-recovery.test.ts test/rls.test.ts
pnpm --filter @cpsdesk/web exec vitest run --maxWorkers=2
node --test scripts/*.test.mjs
```

For Playwright use an isolated, migrated and seeded local stack with PostgreSQL, Redis, SeaweedFS and Mailpit. The first setup stopped before tests because the copied PostgreSQL initialization directory was unreadable inside the container. Only the disposable fixture permissions changed. The fresh stack started successfully.

```sh
pnpm --filter @cpsdesk/web e2e settings/permissions.spec.ts shell/skip-navigation.spec.ts shell/language-switch.spec.ts --workers=1
```

The English phone case in `settings/permissions.spec.ts:19` timed out after 30 seconds opening Roles & permissions. The click target detached before the discard assertions ran. The English desktop and Arabic phone cases passed. On a fresh stack with the same local Chromium executable, the English phone case passed three consecutive isolated runs plus two setup checks. Repeating the original sequence with `--trace=retain-on-failure` on another fresh stack passed all 20 checks. The original failure remains unexplained.

```sh
pnpm --filter @cpsdesk/web e2e settings/permissions.spec.ts --project=phone --grep 'en .*counts an unsaved role change' --repeat-each=3 --workers=1
```

The 18 paired isolation cases are a subset of the API retest. Count them once. The P14 branch passed all 49 script tests, including four new evaluator tests counted separately from the candidate. No sustained traffic, live provider checks, customer data or deployment were involved.

## Open decisions

| Owner | Remaining risk | Evidence needed to close |
| --- | --- | --- |
| Engineering | Intermittent phone navigation timeout before the discard action. | Review the intermittent failure before sign-off. If it recurs, inspect the retained trace for navigation and rendering issues. |
| Engineering and rollback owner | The deployed build could differ from the tested build. | Verify provenance, configuration and both retrievable image pairs. Rehearse rollback in the approved isolated environment using the [delivery checklist](delivery-and-recovery.md). |
| Operations and rollback owner | Same-cluster recovery cannot establish survival of host or object-store loss. | Restore an independent backup and matching file versions. Verify committed audit continuity across agencies and compare measured recovery time and data loss with approved targets. |
| Product and engineering | Local tests leave accessibility, operator handoff and performance limits unresolved. | Review [accessibility follow-ups](accessibility-and-localization.md), independent P13 handoff results and the limits of the [earlier latency sample](decisions/0005-menu-permissions.md). Record disposition, owner and review date for each remaining issue. |
| Release owner | No decision has been recorded for a specific deployment. | Record the exact revision, immutable digests, environment, approvals and UTC decision. Keep production unchanged until the demo review is complete. |

MCP remains subject to its [separate gates](mcp-phase-7.md). No additional access or capability is included in this assessment.
