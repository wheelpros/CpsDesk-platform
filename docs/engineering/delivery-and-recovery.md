# Portal delivery and recovery

Use this checklist for one environment and one release at a time. The release owner records the decision, the operator collects observations and a second reviewer verifies the retained release and recovery evidence. Keep the signed record outside the repository. Production changes require a separate decision after demo validation. MCP activation follows its [own gates](mcp-phase-7.md).

## 1. Identify what was tested

- [ ] Record the target environment, UTC window, operator, reviewer, release owner, full Git revision and previous good revision. Link the successful CI and CodeQL runs for the exact release revision. Check the merge revision separately from the PR head.
- [ ] Collect the API and web repository names, immutable registry digests, build provenance, platform, scan results and test results for those exact images. Compare the provenance with the Git revision. Keep the same digest type throughout, including for multi-platform builds.
- [ ] Verify both previous images can still be retrieved and their configuration is available. Protect them from cleanup through the rollback window. Check whether older web clients and cached assets work with the new API and whether the previous API can read the upgraded schema.
- [ ] Stop if a build cannot be tied to a tested image. The [CI workflow](../../.github/workflows/ci.yml) builds and scans local images tagged with the Git SHA. It does not publish a registry digest or prove which image Coolify runs. A rebuild can change base layers and operating system packages. Test and scan the actual candidate before promotion.

## 2. Review configuration and state

- [ ] Compare the non-secret configuration with the approved snapshot. Include agency host routing, TLS termination, trusted proxies, service identities, datastore and bucket identifiers, worker topology, authentication settings and flag states. Record secret **version references** only. Keep demo accounts, seeds and reset controls out of production. Keep existing MCP settings unchanged.
- [ ] Confirm API and workers share the intended database and queue namespace. Verify the web fallback cannot answer API or discovery requests. See [deployment routing and health](../../README.md#deployment).
- [ ] Compare the applied migration history with the candidate journal and SQL. Record compatibility, lock impact, migration owner and a forward repair plan. Coolify runs pending migrations after the API deploy, using the owner role, so approving a push to `production` approves its migrations too. See [releasing](../../README.md#releasing). Stop on a partial migration or incompatible fallback.
- [ ] Record the agreed maximum data loss and recovery time, backup completion time, independent storage location, encryption key availability and latest successful restore. Include database recovery logs and versioned object data at a consistent cutoff. A backup on the same host alone cannot cover host loss.

## 3. Compare the running and retained releases

Prepare two independent records. Build the plan from reviewed test evidence. Obtain actual rows from the deployment inventory and retained artifact store. Use separate files per environment. Never supply a raw environment file, customer data, secrets or a digest of secret values.

| Record            | Exact fields                                                                                                                                 |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Plan object       | `targets` (unique replica labels), `candidate` and `rollback` (release objects)                                                              |
| Observation array | One object per target with `target`, `running` and `retained`. Both releases use the shape below.                                            |
| Release object    | `revision` (40 lowercase hexadecimal characters), `api`, `web` and `config` (each `sha256:` followed by 64 lowercase hexadecimal characters) |

Use stable target labels with 1–63 lowercase letters, digits or hyphens. Hash the exact bytes of the approved, sanitized configuration snapshot and independently exported equivalent using the same serialization. Use [synthetic examples](../../scripts/release-trace.test.mjs) to check the structure.

```sh
node scripts/release-trace.mjs reviewed.json < observed.json
```

Exit 0 means records match. Exit 1 means drift. Exit 2 means invalid or incomplete evidence. Hold on either failure. The tool cannot authenticate a record, verify CI or retrieve an image. Compare at a stable point after convergence. During a rollback drill prepare a separate reviewed plan naming the restored pair as the expected running release and the actual retained pair as fallback.

## 4. Rehearse in an approved isolated environment

1. Start with the retained release and synthetic data for two agencies. Record baseline audit IDs, full row fingerprints in stable order, file version identifiers and checksums. Mark a committed change for each agency and a deliberately aborted transaction. Keep outbound integrations disabled.
2. Exercise the candidate API and web independently in their approved compatibility order. Check readiness, database health, sign-in, a permitted read, a denied cross-agency read, an upload and download, worker progress and queue health. Record an additional committed audit event before rollback.
3. On drift, degraded health, authorization failure or audit discrepancy, stop promotion. Quiesce writes and workers if consistency is at risk. Restore the retained application images and compatible configuration in the reviewed order. Preserve the live database and file versions. Avoid reverse migrations and shared Redis flushes.
4. Compare the running digests and repeat the checks. Require every committed audit event, including the one written by the candidate, to survive unchanged. Confirm the aborted event is absent, tenant isolation holds and a new write appends history. Prevent duplicate job delivery before resuming workers.
5. Rehearse data recovery separately. Restore into a fresh isolated target, replay the recovery log to the agreed cutoff and recover matching object versions. Verify file checksums, migration history, constraints, role grants, tenant visibility and audit continuity against the independent baseline. Hold on any missing committed audit event. A stale snapshot alone cannot recover later writes.
6. Record start and finish times, actual recovery time, latest recovered transaction, reconciled counts, deviations and reviewer decision. Escalate missing evidence, missed objectives or incompatible schema to the release owner. Never overwrite a source database during rehearsal.

## Local regression checks

Run with locked dependencies and a local Docker engine. The build context test uses a synthetic folder and a scratch image. The database test uses PostgreSQL 17 in Testcontainers. It migrates only a disposable source and restores its archive to a second database in the same cluster.

```sh
node --test scripts/build-context.test.mjs scripts/release-trace.test.mjs
pnpm --filter @cpsdesk/db exec vitest run test/audit-events.test.ts test/audit-recovery.test.ts test/rls.test.ts
```

The [database test](../../packages/db/test/audit-recovery.test.ts) checks transaction rollback, complete audit rows, tenant isolation, denial of deletion and a new append. Cluster roles already exist. The test does not demonstrate rebuilding roles after host loss, file recovery, point-in-time replay, image rollback or recovery time under service traffic.
