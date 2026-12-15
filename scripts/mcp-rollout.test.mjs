import assert from "node:assert/strict";
import test from "node:test";
import { snapshot, verify } from "./mcp-test-support.mjs";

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
