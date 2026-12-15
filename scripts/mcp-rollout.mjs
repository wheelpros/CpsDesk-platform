// Offline comparison of an independent review plan and completed stage records.
// A decision reference is a lookup key. This command cannot authenticate its signer.
import { isDeepStrictEqual as equal } from "node:util";
import { digest, fields, profile, requireEvidence, fleet } from "./mcp-evidence.mjs";

function instant(value) {
  const ms = Date.parse(value);
  requireEvidence(typeof value === "string" && new Date(ms).toISOString() === value);
  return ms;
}

function record(row, extra, checks, check) {
  fields(row, "stage revision decision start end checks " + extra);
  fields(row.checks, checks);
  for (const key of checks.split(" ")) check(row.checks[key] === true, key);
}

function prepare({ manifest, row, plan, start, end, check }) {
  profile(manifest);
  record(
    row,
    "release fallback backupAt restoredAt",
    "scope edge schema redis clocks alerts peak jobs recovery replay onCall",
    check,
  );
  const { release } = manifest;
  check(!release.pilot && !release.cimd && equal(row.release, release), "disabled profile");
  check(
    equal(row.fallback, plan.fallback) &&
      !equal(row.fallback, { api: release.api, web: release.web }),
    "fallback pair",
  );
  const backup = instant(row.backupAt);
  const restored = instant(row.restoredAt);
  check(start <= backup && backup < restored && restored <= end, "restore order");
}

const hour = 3600000;
function disabled({ manifest, row, previous, start, end, check }) {
  record(
    row,
    "apiReady workersReady webReady fleet",
    "engineering acceptance infrastructure rollback deployment schema drain attended busy login sessions queues deduplication",
    check,
  );
  check(equal(manifest, previous.manifest), "prepared manifest");
  const api = instant(row.apiReady),
    workers = instant(row.workersReady),
    web = instant(row.webReady);
  check(
    Math.min(api, workers) >= start && Math.max(api, workers) <= web && web <= end,
    "replacement order",
  );
  check(end - web >= hour, "attended hour");
  check(
    !manifest.release.pilot && !manifest.release.cimd && fleet(manifest, row.fleet).length === 0,
    "disabled fleet",
  );
}

const stages = new Map([
  ["7B", prepare],
  ["7C", disabled],
]);

export function rollout(plan, rows) {
  fields(plan, "revision fallback stages");
  requireEvidence(typeof plan.revision === "string" && /^[0-9a-f]{40}$/.test(plan.revision));
  fields(plan.fallback, "api web");
  for (const hash of Object.values(plan.fallback))
    requireEvidence(typeof hash === "string" && digest.test(hash));
  requireEvidence(
    Array.isArray(plan.stages) &&
      Array.isArray(rows) &&
      rows.length > 0 &&
      rows.length === plan.stages.length,
  );
  const failures = [];
  const decisions = new Set();
  let previous;
  for (const [i, item] of plan.stages.entries()) {
    fields(item, "stage manifest decision");
    const { stage, decision, manifest } = item;
    requireEvidence(stages.has(stage) && stage === Array.from(stages.keys())[i]);
    requireEvidence(
      typeof decision === "string" &&
        /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,79}$/.test(decision) &&
        !decisions.has(decision),
    );
    decisions.add(decision);
    const row = rows[i];
    const start = instant(row.start);
    const end = instant(row.end);
    const check = (ok, name) => {
      if (!ok) failures.push(stage + " " + name);
    };
    check(
      row.stage === stage && row.revision === plan.revision && row.decision === decision,
      "review binding",
    );
    check(start < end && end <= Date.now() && (!previous || previous.end <= start), "window");
    stages.get(stage)({ plan, manifest, row, start, end, previous, check });
    previous = { stage, manifest, end };
  }
  return failures;
}
