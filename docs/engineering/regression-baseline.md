# Engineering Excellence regression comparison

## Scope

The owner selected the last main revision before P1 as a reconstructed baseline. The available audit register had no completed findings. This comparison cannot establish closure of an original P0 backlog.

| Reference | Full Git revision | Selection |
| --- | --- | --- |
| Reconstructed baseline | `cadaf912791306eb9751cb4c8180c22c6980b4f2` | First parent of the [P1 merge](https://github.com/wheelpros/CpsDesk-platform/pull/48) |
| Candidate | `dfa6d448b878e520b69522ce7b17e46605e09fb2` | [P12 merge](https://github.com/wheelpros/CpsDesk-platform/pull/63) on main |

The baseline [CI run](https://github.com/wheelpros/CpsDesk-platform/actions/runs/49674442819) passed nine jobs and [CodeQL](https://github.com/wheelpros/CpsDesk-platform/actions/runs/49674442942) passed one. The candidate has an additional consent and readiness job. The two revisions use the same lockfile and migration tree. Neither fact identifies the images installed in an environment.

## Paired regression

Both revisions passed **18 of 18** tests in the same four unchanged test files. There were no skips or failures. Cases include cross-agency password reset and sign-up handling, private forms, file access, project edits and phase visibility. This is a behavior comparison. Test runner durations are unsuitable for portal latency claims.

Use separate clean checkouts with Node 22.24.0, pnpm 12.23.0 and local Docker. Each file uses a disposable PostgreSQL fixture with synthetic agencies. Run the following in each checkout with Bash.

```sh
git rev-parse HEAD
pnpm install --frozen-lockfile
pnpm turbo run build --filter=@cpsdesk/api...
pnpm --filter @cpsdesk/api exec vitest run --maxWorkers=2 test/api/isolation/{auth,forms,library,projects}.test.ts
```

## What changed

| Evidence | Baseline | Candidate |
| --- | ---: | ---: |
| API isolation test files | 34 | 36 |
| Web Playwright spec files | 40 | 44 |
| Engineering decision records | 3 | 5 |
| Node test files under scripts | 2 | 4 |

Counts describe the scope of the inventory. They do not measure coverage or imply that every scenario ran. In a clone with both revisions, reproduce the file counts in table order and verify that the paired tests, migration tree and lockfile have no differences.

```sh
base=cadaf912791306eb9751cb4c8180c22c6980b4f2
candidate=dfa6d448b878e520b69522ce7b17e46605e09fb2
for ref in "$base" "$candidate"; do
  git ls-tree -r --name-only "$ref" | awk '
    /^apps\/api\/test\/api\/isolation\/.*\.test\.ts$/ { isolation++ }
    /^apps\/web\/e2e\/.*\.spec\.ts$/ { browser++ }
    /^docs\/engineering\/decisions\/.*\.md$/ { decisions++ }
    /^scripts\/.*\.test\.mjs$/ { scripts++ }
    END { print isolation, browser, decisions, scripts }'
done
git diff --exit-code "$base" "$candidate" -- pnpm-lock.yaml packages/db/drizzle apps/api/test/api/isolation/{auth,forms,library,projects}.test.ts
```

The [browser configuration](../../apps/web/playwright.config.ts) now serializes workers within each CI shard and fails on focused tests or retry-only passes. The [CI workflow](../../.github/workflows/ci.yml) runs consent against the built portal and the offline readiness tests. The [menu decision](decisions/0005-menu-permissions.md) describes the earlier P10 performance sample. Its candidate differs from this revision. No additional performance run was conducted here.
