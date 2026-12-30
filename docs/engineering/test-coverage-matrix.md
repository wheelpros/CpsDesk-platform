# Critical workflow test matrix

Choose the row that describes the failure a person would experience. Run the smallest test that demonstrates the change, then run the adjacent boundary tests. A working screen alone cannot establish which rows the application role can read.

## What must survive a change

Paths in the API column start at `apps/api/test/api/`. Browser paths start at `apps/web/e2e/`. These are representative entry points. Check the run results before marking a workflow as passed.

| Workflow | Required evidence | API and isolation | Other evidence |
|---|---|---|---|
| Agency selection and sign-in | Correct agency and role, equivalent 404s for inaccessible records, denied writes leave data intact | `auth/`, `isolation/auth.test.ts`, `isolation/clients.test.ts` | `packages/db/test/rls.test.ts`, `auth/sign-in.spec.ts` |
| Staff permissions | A person loses access on the next request after a denial. Other staff retain their own permissions. | `settings/permissions-settings.test.ts`, `isolation/permissions.test.ts` | `packages/permissions/test/decide.test.ts`, `settings/permissions.spec.ts` |
| Forms and client records | Review the version shown. Refused decisions have no effect on publication, audit or email. Retired merge routes return 404. Accounts, submitted answers and file access stay separate. | `clients/client-accounts.test.ts`, `forms/forms-build.test.ts`, `forms/forms-lifecycle.test.ts`, `forms/forms-answer.test.ts`, `isolation/forms.test.ts` | `forms/review.spec.ts`, `forms/answer.spec.ts` |
| Contracts | Only the people asked can sign, once, and only the version they read. A signed text never changes. A client sees no draft and nothing that was taken back. | `contracts/`, `isolation/contracts.test.ts`, `packages/db/test/contracts.test.ts` | `contracts/` |
| File sharing | Only intended recipients see files. Revocation takes effect immediately. Failed uploads leave no object behind. | `library/library-sharing.test.ts`, `library/library-files.test.ts`, `isolation/library.test.ts` | `files.spec.ts`, `apps/api/test/integration/s3-object-store.test.ts` |
| Two-step sign-in | No session before the code. Codes work once, wrong ones are limited, a reset or new password ends trust. The Director can only use the app. | `auth/two-step/`, `isolation/auth.test.ts` | `unit/core/two-step/`, `two-step/sign-in.spec.ts` |
| Project delivery | Preserve assignment history and individual progress. A hidden phase stays inaccessible. | `projects/phase-assignments.test.ts`, `isolation/projects.test.ts` | `projects/phase-form.spec.ts`, `packages/db/test/projects.test.ts` |
| Notifications | Deliver once to the correct audience and keep private content out of messages. | `notifications/events.test.ts`, `notifications/delivery.test.ts`, `isolation/notifications.test.ts` | `notifications.spec.ts`, `apps/api/test/integration/smtp-mailer.test.ts` |
| OAuth and MCP | Consent, denial, expiry, disconnect and restart preserve agency boundaries. Discovery exposes only the approved read-only `whoami` tool. Area access is the narrowest of the release, the Director, the approval and current permissions. | `isolation/mcp-access.test.ts`, `isolation/mcp-protocol.test.ts`, `isolation/mcp-lifecycle.test.ts`, `isolation/mcp-persistence.test.ts` | `packages/db/test/oauth-grants.test.ts`, `apps/api/test/browser/`, `scripts/mcp-*.test.mjs` |
| Language, keyboard and layout | Complete the affected task in Arabic and English on phone and desktop. Check direction, focus, accessible names, overflow and axe findings. | Exercise the same user and workflow as the API case | `shell/skip-navigation.spec.ts`, `shell/language-switch.spec.ts`, `apps/web/src/locales/locales.test.ts` |

## Where to add a regression

- Put pure rules next to the web code, under `apps/api/test/unit/` or in the owning package's tests. Table-test valid, absent, invalid and denied inputs. Keep the smallest failing example for a bug.
- Check request validation and response contracts at the HTTP boundary. Compare the original JSON with the parsed result when extra fields would disclose data. See `apps/api/test/api/support/form-fixtures.ts` for staff and client projections.
- Exercise repositories through the real service and application role. Use `@cpsdesk/db/testing` and Testcontainers for database policies, migrations and transactions. Use owner access only for arrangement or independent inspection. Every agency endpoint needs a two-agency case in `isolation/<module>.test.ts`.
- Reuse `apps/api/test/api/support/test-app.ts` and feature fixtures such as `apps/api/test/api/forms/review-fixture.ts`. Share costly setup within a file. Give destructive cases their own records and permission changes their own actors. Seed every state that a sort or count assertion needs. Drain pending deliveries before taking a mail snapshot. Compare stored keys before and after cleanup.
- Reuse `apps/web/e2e/support/portal.ts` and `apps/web/e2e/support/accessibility.ts`. Wait for the changed record and completed transition before measuring the page. Keep English and Arabic assertions together when only labels differ.
- Keep doubles at external boundaries. A recording mailer proves recipients and message content. SMTP delivery needs the adapter test. Mocked connected-app screens cover rendering. The local built-portal test exercises the API and consent flow, while actual host acceptance requires separate evidence.

## Checks and completion criteria

1. Run the affected suites on a clean build. For shared fixtures, also run the suspected case alone and rerun the file with shuffled tests. Record the seed, original failure and result. Keep the same assertion when extracting a helper.
2. Check [CI](../../.github/workflows/ci.yml) for formatting, lint, types, build, unused code, migration drift, dependency advisories, workspace tests, consent and readiness, four browser shards, secret and image scans and Compose validation. Report skipped or unrun checks explicitly.
3. In CI each browser shard owns one seeded database and one worker. Test-level sharding stays enabled. Focused tests and cases passing only on retry fail the run. Use the first failure and the shard report to reproduce it. Keep retries diagnostic.
4. Require a passing authorized path and a denied or failed path with observable postconditions for a state change. Check stale or concurrent requests when two actors can decide the same record. Confirm that the test still fails when its expected effect is absent.
5. Record residual risks, rollback and the affected matrix rows in the PR. Keep logs free of session data. A green local run cannot establish production readiness.

### Reproduction commands

Use a disposable stack as described in [testing standards](testing-standards.md). Run browser commands after building the apps and installing Chromium. The environment assignments below use a POSIX shell.

```sh
pnpm --filter @cpsdesk/db exec vitest run test/rls.test.ts
pnpm --filter @cpsdesk/api exec vitest run test/api/forms/ test/api/isolation/forms.test.ts --maxWorkers=1 --sequence.shuffle.tests --sequence.seed=311
pnpm --filter @cpsdesk/web exec playwright test e2e/files.spec.ts e2e/forms/list.spec.ts --workers=1
pnpm run test:mcp-readiness
MCP_LOCAL_PORTAL=1 pnpm --filter @cpsdesk/api test:consent --maxWorkers=1
```

### Follow-up priorities

- **First**, reproduce any retry-only result with the same seed, shard and viewport. Review shared seeded account changes across journeys. Serial execution prevents concurrent writes but cannot undo state from an earlier test.
- **Next**, separate setup and lifecycle cases in `clients/client-accounts.test.ts`, `library/library-files.test.ts` and `inquiries/inquiries-leads.test.ts` when changing those suites. They exceed 300 physical lines. Preserve case names and compare discovery before and after extraction.
- **Before making a performance claim**, run `MCP_LOCAL_CAPACITY=1 pnpm --filter @cpsdesk/api exec vitest run test/api/isolation/mcp-capacity.test.ts --maxWorkers=1` on a quiet machine. Compare repeated samples under the same conditions. It measures local portal latency with concurrent identity calls and checks continued portal access. It sets no production latency target. For database changes, retain query counts and plans on representative disposable data.
