// Offline comparison of an independent review plan and completed stage records.
// A decision reference is a lookup key. This command cannot authenticate its signer.
import { isDeepStrictEqual as equal } from "node:util";
import {
  digest,
  fields,
  profile,
  requireEvidence,
  fleet,
  observation,
  cohort,
  observeCohort,
} from "./mcp-evidence.mjs";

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

const clients = new Map([
  ["cpsdesk-chatgpt", "https://chatgpt.com/oauth/client.json"],
  ["cpsdesk-claude", "https://claude.ai/oauth/mcp-oauth-client-metadata"],
]);

// Only the reviewed flag/configuration and roster changes may differ between stages.
function frozen(manifest) {
  const { domain, control, targets, release } = manifest;
  const { api, web, postgres, redis, cookieVersion } = release;
  return {
    domain,
    control,
    targets: [...targets].sort(),
    api,
    web,
    postgres,
    redis,
    cookieVersion,
  };
}

function journey({ row, previous, manifest, start, end, check }, clientId, cimd) {
  check(
    equal(frozen(manifest), frozen(previous.manifest)) &&
      manifest.agency === previous.manifest.agency,
    "pilot boundary",
  );
  check(end - start >= 24 * hour, "24 hours");
  check(
    manifest.release.pilot &&
      manifest.release.cimd === cimd &&
      fleet(manifest, row.fleet).length === 0,
    "pilot fleet",
  );
  const expected = manifest.targets.map((target) => ({
    target,
    clientId,
    scope: "whoami",
    tools: ["whoami"],
    exchange: 200,
    call: 200,
    refresh: 200,
    disconnect: 204,
    oldBearer: 401,
    oldRefresh: 400,
  }));
  requireEvidence(Array.isArray(row.journeys));
  check(
    row.journeys.length === expected.length &&
      expected.every((sample) => row.journeys.some((j) => equal(j, sample))),
    "client lifecycle",
  );
}

function pilot(ctx) {
  const { row, item, check } = ctx;
  record(
    row,
    "fleet journeys",
    "activation vendor syntheticRoster closedPolicy director isolation denial audit peak jobs reconsent",
    check,
  );
  requireEvidence(clients.has(item.application));
  journey(ctx, item.application, false);
}

function metadata(ctx) {
  const { manifest, previous, row, check } = ctx;
  if (!manifest.release.cimd) {
    record(row, "release", "deferCimd", check);
    check(
      equal(manifest, previous.manifest) && equal(row.release, manifest.release),
      "static deferral",
    );
    return;
  }
  record(
    row,
    "fleet journeys",
    "activation vendor bothOrigins egress pins cold warm expiry busy denial status recovery staticFallback",
    check,
  );
  journey(ctx, clients.get(previous.application), true);
}

function fullDays(ctx, days) {
  const first = Date.parse(days[0].date);
  const afterLast = Date.parse(days.at(-1).date) + 24 * hour;
  ctx.check(first === ctx.start && afterLast === ctx.end, "UTC coverage");
}

function stabilize(ctx) {
  const { row, manifest, previous, check } = ctx;
  record(row, "days", "continuation monitoring support headroom incidents drills", check);
  check(equal(manifest, previous.manifest), "frozen pilot");
  for (const failure of observation(manifest, row.days)) check(false, failure);
  fullDays(ctx, row.days);
}

function expand(ctx) {
  const { manifest, row, previous, check } = ctx;
  record(
    row,
    "fleet observations rollback",
    "expansion staff director capacity clients isolation support incidents drills",
    check,
  );
  const prior = previous.manifest.release.agencies;
  const roster = manifest.cohort;
  check(cohort(manifest, row.fleet).length === 0, "expanded fleet");
  check(
    equal(frozen(manifest), frozen(previous.manifest)) &&
      manifest.release.cimd === previous.manifest.release.cimd,
    "frozen boundaries",
  );
  check(
    prior.every((a) => roster.includes(a)) &&
      roster.length > prior.length &&
      (prior.length > 1 || roster.length === 2),
    "additive roster",
  );
  for (const failure of observeCohort(manifest, row.observations)) check(false, failure);
  for (const entry of row.observations) fullDays(ctx, entry.days);
  // Rehearsal evidence covers one record per agency on every replacement target.
  const samples = roster.flatMap((agency) =>
    manifest.targets.map((target) => ({
      agency,
      target,
      session: 200,
      ...(prior.includes(agency)
        ? { call: 200, refresh: 200 }
        : { oldBearer: 401, oldRefresh: 400 }),
    })),
  );
  requireEvidence(Array.isArray(row.rollback));
  check(
    row.rollback.length === samples.length &&
      samples.every((sample) => row.rollback.some((r) => equal(r, sample))),
    "group rollback",
  );
}

function handover({ plan, previous, manifest, row, start, end, check }) {
  record(
    row,
    "release application priorDecisions fallback nextShift nextReview",
    "security privacy operations support alerts emergency archive limitations production",
    check,
  );
  check(
    equal(manifest, previous.manifest) &&
      equal(row.release, manifest.release) &&
      row.application === previous.application,
    "accepted scope",
  );
  check(equal(row.fallback, plan.fallback), "fallback pair");
  check(
    equal(
      row.priorDecisions,
      plan.stages.slice(0, -1).map((item) => item.decision),
    ),
    "decision history",
  );
  const shift = instant(row.nextShift);
  check(shift >= start && shift <= end, "shift acknowledgment");
  check(instant(row.nextReview) > Date.now(), "review expired");
}

function follows(stage, prior) {
  if (stage === "7H" || stage === "7G") return prior === "7F" || prior === "7G";
  return (
    stage === { start: "7B", "7B": "7C", "7C": "7D", "7D": "7E", "7E": "7F" }[prior ?? "start"]
  );
}

const stages = new Map([
  ["7B", prepare],
  ["7C", disabled],
  ["7D", pilot],
  ["7E", metadata],
  ["7F", stabilize],
  ["7G", expand],
  ["7H", handover],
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
    fields(
      item,
      item.stage === "7D" ? "stage manifest decision application" : "stage manifest decision",
    );
    const { stage, decision, manifest } = item;
    requireEvidence(stages.has(stage) && follows(stage, previous?.stage));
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
    stages.get(stage)({ plan, item, manifest, row, start, end, previous, check });
    previous = { stage, manifest, end, application: item.application ?? previous?.application };
  }
  return failures;
}
