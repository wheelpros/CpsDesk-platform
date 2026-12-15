import assert from "node:assert/strict";
import test from "node:test";
import { verify } from "./mcp-test-support.mjs";
import {
  prepare,
  disabled,
  pilot,
  metadata,
  stable,
  expanded,
  handover,
  days,
  time,
} from "./mcp-rollout-fixtures.mjs";
const review = (data, code = 0) => verify(data, code, "rollout");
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
  data.manifest.stages[2].manifest.release.api = data.manifest.fallback.api;
  data.manifest.stages[2].manifest.release.cimd = true;
  assert.match(review(data, 1), /pilot boundary.*24 hours.*pilot fleet/);
  data.manifest.stages[2].application = "unknown";
  review(data, 2);
});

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
  data.manifest.stages[4].manifest.release.config = data.manifest.fallback.api;
  data.rows[4].days[3].baselineUs = 115540;
  data.rows[4].days[5].auditGaps = 1;
  assert.match(review(data, 1), /frozen pilot.*day 4 baseline p95.*day 6 security or audit/);
});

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

test("7H binds the handover to the observed scope with or without expansion", () => {
  review(handover(expanded()));
  review(handover(stable()));
  const d = handover(expanded());
  const last = d.rows.at(-1);
  last.priorDecisions.pop();
  last.release.agencies.pop();
  last.fallback.api = "private-marker";
  last.nextShift = last.nextReview = time(407);
  last.checks.security = false;
  assert.match(
    review(d, 1),
    /security.*accepted scope.*fallback pair.*decision history.*shift acknowledgment.*review expired/,
  );
});
test("7H cannot bypass the observation period or erase earlier failures", () => {
  const d = handover(stable(false));
  d.rows[1].checks.acceptance = false;
  assert.match(review(d, 1), /7C acceptance/);
  d.rows.splice(4, 1);
  d.manifest.stages.splice(4, 1);
  review(d, 2);
});

test("7H rejects a stale decision, mismatched review ID and unsigned handover", () => {
  const data = handover(stable(false));
  const final = data.rows.at(-1);
  final.decision = "private-marker";
  final.checks.production = false;
  final.end = new Date(Date.now() + 86400000).toISOString();
  assert.match(review(data, 1), /7H review binding.*window.*production/);
  delete final.checks.production;
  review(data, 2);
});

test("7H accepts a second distinct group only after another observed week", () => {
  const data = expanded();
  const plan = structuredClone(data.manifest.stages.at(-1));
  const row = structuredClone(data.rows.at(-1));
  row.decision = plan.decision = "second-expansion";
  const { manifest } = plan;
  manifest.cohort.push("east");
  manifest.release.agencies.push("east");
  row.start = time(408);
  row.end = time(576);
  const west = row.fleet.filter((r) => r.issuer === "https://west.cpsdesk.test");
  row.fleet.push(
    ...JSON.parse(JSON.stringify(west).replaceAll("west.cpsdesk.test", "east.cpsdesk.test")),
  );
  for (const replica of row.fleet) replica.release = structuredClone(manifest.release);
  row.observations = manifest.cohort.map((agency) => ({ agency, days: days(manifest, 408) }));
  row.rollback = manifest.targets.flatMap((target) => [
    { agency: "acme", target, session: 200, call: 200, refresh: 200 },
    { agency: "west", target, session: 200, call: 200, refresh: 200 },
    { agency: "east", target, session: 200, oldBearer: 401, oldRefresh: 400 },
  ]);
  data.manifest.stages.push(plan);
  data.rows.push(row);
  review(handover(data));
  row.rollback.pop();
  assert.match(review(data, 1), /group rollback/);
});
