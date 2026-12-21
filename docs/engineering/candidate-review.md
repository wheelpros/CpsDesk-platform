# Release candidate review

Use a full Git SHA and a separate review record for each candidate. Check the [regression comparison](regression-baseline.md), [workflow matrix](test-coverage-matrix.md) and [delivery checklist](delivery-and-recovery.md) before presenting a decision. Keep application delivery separate from any [MCP rollout](mcp-phase-7.md).

## Confirm the build

Retrieve fresh exports from the repository under review. Identify the latest CI and CodeQL push runs on main for the chosen revision. Check GitHub for pending reruns, superseding attempts, failures and exclusions. The commands below use the P12 merge as a reproducible example. Replace all three identifiers together for a new candidate.

```sh
set -eu
repo=wheelpros/CpsDesk-platform
revision=dfa6d448b878e520b69522ce7b17e46605e09fb2
ci=49833955710
analysis=49833955736
gh run list --repo "$repo" --branch main --commit "$revision" --event push
exports=$(mktemp -d)
fields=url,databaseId,headSha,headBranch,event,workflowName,status,conclusion,jobs
gh run view "$ci" --repo "$repo" --json "$fields" > "$exports/ci.json"
gh run view "$analysis" --repo "$repo" --json "$fields" > "$exports/codeql.json"
node scripts/candidate-checks.mjs "$revision" "$exports/ci.json" "$exports/codeql.json"
```

Run the checker from the revision under review. The current CI inventory includes a Docker build and scan for Connect as well as the API and web images. The historical example predates Connect and needs its own revision’s inventory. Run application tests in a clean checkout of the exact candidate. Keep exports outside the repository. A failed download or an incomplete export is a hold.

| Exit | Meaning | Action |
| --- | --- | --- |
| 0 | Both records match the revision, repository, main push trigger and expected successful job inventory. | Inspect skipped cases and match the actual artifacts and environment separately. |
| 1 | A run, job or source did not match. | Review the reported checks. Wait for in-progress checks. Investigate failures or intentional workflow changes before rerunning. |
| 2 | Invalid input or unreadable export. | Retrieve both records again and verify the arguments. |

The checker compares submitted records. It cannot verify their authenticity, select the latest attempt, inspect individual test results or prove a deployment. Review the job inventory alongside changes to [CI](../../.github/workflows/ci.yml) or [CodeQL](../../.github/workflows/codeql.yml). Keep unexpected job changes visible until reviewed. Run `node --test scripts/candidate-checks.test.mjs` after changing the checker.

## Review and record

1. **Engineering** records the SHA, CI links, artifact digests and configuration fingerprint. Compare both API and web with the tested release, including the retained fallback. Record failures, retries, exclusions and unexecuted checks separately.
2. **Product** reviews the affected user journeys, remaining limitations and acceptable impact. Record who accepted each residual risk, the mitigation, follow-up and review date. A missing decision remains pending.
3. **Operations** attaches independent backup and restore evidence, recovery objectives, rollback owner and timing. Confirm a compatible database and retained images. Any uncertainty about tenant boundaries, missing audit events or recovery blocks promotion.
4. **Release owner** records the explicit decision, environment, exact artifact pair, time and scope. Preserve previous review records when the candidate changes. Escalate unexpected errors or loss of access to the rollback owner. Use the delivery checklist for the approved recovery sequence.

A release decision for one build or environment does not approve expansion, new tools, additional access or deployment elsewhere.
