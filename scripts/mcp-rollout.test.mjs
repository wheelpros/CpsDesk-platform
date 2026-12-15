import assert from "node:assert/strict";
import test from "node:test";
import { snapshot, verify, week, group } from "./mcp-test-support.mjs";

const revision = "a".repeat(40);
const fallback = { api: "sha256:" + "d".repeat(64), web: "sha256:" + "e".repeat(64) };
const time = (hour) => new Date(Date.UTC(2025, 0, 1, hour)).toISOString();
const review = (data, code = 0) => verify(data, code, "rollout");
function append(data, stage, manifest, from, to, checks, values) {
  const decision = "review-" + data.rows.length;
  data.manifest.stages.push({ stage, manifest, decision });
  data.rows.push({
    stage,
    decision,
    revision,
    start: time(from),
    end: time(to),
    checks: Object.fromEntries(checks.split(" ").map((k) => [k, true])),
    ...values,
  });
  return data;
}
function prepare() {
  const { manifest } = snapshot("off");
  return append(
    { manifest: { revision, fallback, stages: [] }, rows: [] },
    "7B",
    manifest,
    0,
    4,
    "scope edge schema redis clocks alerts peak jobs recovery replay onCall",
    {
      release: structuredClone(manifest.release),
      fallback: structuredClone(fallback),
      backupAt: time(1),
      restoredAt: time(3),
    },
  );
}
test("7B checks the disabled release, fallback pair and backup chronology", () => {
  review(prepare());
  const data = prepare();
  data.rows[0].restoredAt = time(0);
  assert.match(review(data, 1), /7B.*restore/);
  data.rows[0].fallback.api = "latest";
  data.rows[0].checks.alerts = false;
  assert.match(review(data, 1), /alerts/);
});
test("7B holds unbound, incomplete or unsafe preparation records", () => {
  for (const change of [
    (d) => (d.rows[0].revision = "b".repeat(40)),
    (d) => (d.rows[0].decision = "private-marker"),
    (d) => (d.rows[0].release.pilot = true),
    (d) => (d.rows[0].checks.replay = false),
    (d) => (d.manifest.stages[0].manifest.release.pilot = true),
  ]) {
    const d = prepare();
    change(d);
    review(d, 1);
  }
  const d = prepare();
  d.rows[0].private = "private-marker";
  review(d, 2);
  d.rows = [];
  review(d, 2);
});

function disabled() {
  const { manifest, rows } = snapshot("off");
  return append(
    prepare(),
    "7C",
    manifest,
    4,
    7,
    "engineering acceptance infrastructure rollback deployment schema drain attended busy login sessions queues deduplication",
    { apiReady: time(5), workersReady: time(5), webReady: time(6), fleet: rows },
  );
}
test("7C checks workers and API before web, then a full attended hour", () => {
  review(disabled());
  for (const change of [
    { workersReady: time(7) },
    { webReady: time(4) },
    { end: time(6) },
    { start: time(3) },
  ]) {
    const data = disabled();
    Object.assign(data.rows[1], change);
    review(data, 1);
  }
});
test("7C rejects a missing gate, fleet leakage, and skipping preparation", () => {
  const data = disabled();
  data.rows[1].checks.rollback = false;
  data.rows[1].fleet[1].routes.oldBearer = 200;
  assert.match(review(data, 1), /7C rollback.*7C disabled fleet/);
  data.rows.shift();
  data.manifest.stages.shift();
  review(data, 2);
});

function journeys(manifest, clientId = "cpsdesk-chatgpt") {
  return manifest.targets.map((target) => ({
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
}
function pilot() {
  const { manifest, rows } = snapshot();
  const data = append(
    disabled(),
    "7D",
    manifest,
    7,
    31,
    "activation vendor syntheticRoster closedPolicy director isolation denial audit peak jobs reconsent",
    { fleet: rows, journeys: journeys(manifest) },
  );
  data.manifest.stages[2].application = "cpsdesk-chatgpt";
  return data;
}
test("7D requires the approved static identity and whoami only on every target", () => {
  review(pilot());
  for (const change of [
    { scope: "other" },
    { tools: ["whoami", "other"] },
    { target: "api-b" },
    { clientId: "cpsdesk-claude" },
    { oldRefresh: 200 },
    { oldBearer: 200 },
  ]) {
    const data = pilot();
    Object.assign(data.rows[2].journeys[0], change);
    assert.match(review(data, 1), /7D client lifecycle/);
  }
});
test("7D holds short pilots, changed images and early metadata negotiation", () => {
  const data = pilot();
  data.rows[2].end = time(30);
  data.manifest.stages[2].manifest.release.api = fallback.api;
  data.manifest.stages[2].manifest.release.cimd = true;
  assert.match(review(data, 1), /pilot boundary.*24 hours.*pilot fleet/);
  data.manifest.stages[2].application = "unknown";
  review(data, 2);
});

function metadata(enabled = true, client = "cpsdesk-chatgpt") {
  const data = pilot();
  data.manifest.stages[2].application = client;
  data.rows[2].journeys = journeys(data.manifest.stages[2].manifest, client);
  const { manifest, rows } = snapshot(enabled ? "cimd" : "static");
  if (!enabled)
    return append(data, "7E", manifest, 31, 32, "deferCimd", {
      release: structuredClone(manifest.release),
    });
  const id =
    client === "cpsdesk-claude"
      ? "https://claude.ai/oauth/mcp-oauth-client-metadata"
      : "https://chatgpt.com/oauth/client.json";
  return append(
    data,
    "7E",
    manifest,
    31,
    55,
    "activation vendor bothOrigins egress pins cold warm expiry busy denial status recovery staticFallback",
    { fleet: rows, journeys: journeys(manifest, id) },
  );
}
test("7E accepts only the original application's exact document ID", () => {
  for (const app of ["cpsdesk-chatgpt", "cpsdesk-claude"]) {
    const d = metadata(true, app);
    review(d);
    d.rows[3].journeys[1].clientId += "?alias";
    d.rows[3].checks.bothOrigins = false;
    assert.match(review(d, 1), /bothOrigins.*client lifecycle/);
  }
});
test("7E can defer explicitly without changing the static release", () => {
  const d = metadata(false);
  review(d);
  d.rows[3].checks.deferCimd = false;
  d.rows[3].release.cimd = true;
  assert.match(review(d, 1), /deferCimd.*static deferral/);
  d.rows[3].journeys = [];
  review(d, 2);
});

function days(manifest, from) {
  return week().rows.map((day, i) => ({
    ...day,
    date: time(from + 24 * i).slice(0, 10),
    release: structuredClone(manifest.release),
  }));
}
function stable(enabled = true) {
  const data = metadata(enabled);
  const manifest = structuredClone(data.manifest.stages[3].manifest);
  return append(
    data,
    "7F",
    manifest,
    72,
    240,
    "continuation monitoring support headroom incidents drills",
    { days: days(manifest, 72) },
  );
}
test("7F anchors all seven days to the frozen pilot after the selected 7E path", () => {
  review(stable());
  review(stable(false));
  const data = stable();
  data.rows[4].days = days(data.manifest.stages[4].manifest, 48);
  assert.match(review(data, 1), /UTC coverage/);
  data.rows.splice(3, 1);
  data.manifest.stages.splice(3, 1);
  review(data, 2);
});
test("7F detects substituted releases and preserves individual day failures", () => {
  const data = stable();
  data.manifest.stages[4].manifest.release.config = fallback.api;
  data.rows[4].days[3].baselineUs = 115540;
  data.rows[4].days[5].auditGaps = 1;
  assert.match(review(data, 1), /frozen pilot.*day 4 baseline p95.*day 6 security or audit/);
});

function expanded() {
  const { manifest, rows } = group("static");
  const observations = manifest.cohort.map((agency) => ({ agency, days: days(manifest, 240) }));
  const rollback = manifest.targets.flatMap((target) => [
    { agency: "acme", target, session: 200, call: 200, refresh: 200 },
    { agency: "west", target, session: 200, oldBearer: 401, oldRefresh: 400 },
  ]);
  return append(
    stable(false),
    "7G",
    manifest,
    240,
    408,
    "expansion staff director capacity clients isolation support incidents drills",
    { fleet: rows, observations, rollback },
  );
}
test("7G requires separate observations and rollback proof for retained and added agencies", () => {
  const data = expanded();
  review(data);
  data.rows[5].rollback[1].oldRefresh = 200;
  data.rows[5].observations[1].days[2].auditGaps = 1;
  assert.match(review(data, 1), /agency 2 day 3 security or audit.*group rollback/);
  const retained = expanded();
  retained.rows[5].rollback[0].call = 401;
  assert.match(review(retained, 1), /group rollback/);
});
test("7G rejects recycling the previous group, targets or window", () => {
  const data = expanded();
  const stage = structuredClone(data.manifest.stages[5]);
  const entry = structuredClone(data.rows[5]);
  data.manifest.stages.push(stage);
  data.rows.push(entry);
  review(data, 2);
  stage.decision = entry.decision = "another-group";
  assert.match(review(data, 1), /window.*additive roster/);
  const partial = expanded();
  partial.rows[5].fleet.pop();
  review(partial, 2);
});
