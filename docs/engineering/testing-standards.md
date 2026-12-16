# Testing standards

Choose tests by the risk they can detect. Keep a failing example for a bug and passing characterization tests for a behavior-preserving extraction. Keep the original assertion when moving a test.

| Layer | Evidence |
|---|---|
| Pure rules | Vitest tables of allowed, invalid, missing and denied inputs |
| API and database | Testcontainers with the application role, two tenants and real transaction boundaries |
| Replicas and queues | Shared Redis, concurrent writes, replay, cancellation, retry and unavailable dependencies |
| Browser | Playwright with English and Arabic, desktop and phone, keyboard checks and axe |
| External clients | Separate approved environment and dated evidence for the actual host |

Use the package manager pinned by package.json and the CI node version. Run `pnpm install --frozen-lockfile` for a fresh checkout. Build affected dependencies first. For API work use `pnpm --filter @cpsdesk/api... run build` and `pnpm --filter @cpsdesk/api exec vitest run <paths>`. Run web journeys with `pnpm --filter @cpsdesk/web e2e` against a disposable seeded stack. Keep secrets and browser sessions out of reports.

For release evidence compare with .github/workflows/ci.yml. Distinguish local samples, measured production outcomes and targets. Report any unrun jobs.

Use the [critical workflow test matrix](test-coverage-matrix.md) to select regression cases, shared fixtures and completion checks.
