import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, unlinkSync, writeFileSync, rmdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

const dir = import.meta.dirname;
const read = (name) => readFileSync(join(dir, "fixtures", name), "utf8");

function run(args, input, status) {
  const result = spawnSync(process.execPath, [join(dir, "mcp-readiness.mjs"), ...args], {
    input: typeof input === "string" ? input : JSON.stringify(input),
    encoding: "utf8",
  });
  assert.equal(result.status, status, result.stderr);
  assert.match(result.stdout, status ? /^$/ : /approval remains separate/);
  assert.doesNotMatch(result.stderr, /private-marker/);
  return result.stderr;
}

const issuer = "https://acme.cpsdesk.test";
const resource = {
  status: 200,
  body: {
    resource: issuer + "/api/mcp",
    authorization_servers: [issuer],
    scopes_supported: ["whoami"],
    bearer_methods_supported: ["header"],
  },
};
const excluded = { server: 404, root: 404, scoped: 404, post: 404, authorize: 404, html: false };

function snapshot(mode = "static") {
  const manifest = JSON.parse(read("mcp-manifest.json"));
  const { release, targets } = manifest;
  release.pilot = mode !== "off";
  release.cimd = mode === "cimd";
  const body = {
    issuer,
    authorization_endpoint: issuer + "/api/oauth/authorize",
    token_endpoint: issuer + "/api/oauth/token",
    revocation_endpoint: issuer + "/api/oauth/revoke",
    token_endpoint_auth_methods_supported: ["none"],
    revocation_endpoint_auth_methods_supported: ["none"],
    grant_types_supported: ["authorization_code", "refresh_token"],
    response_types_supported: ["code"],
    scopes_supported: ["whoami"],
    code_challenge_methods_supported: ["S256"],
    authorization_response_iss_parameter_supported: true,
  };
  if (release.cimd) body.client_id_metadata_document_supported = true;
  const enabled = {
    server: { status: 200, body },
    root: resource,
    scoped: structuredClone(resource),
    post: 401,
    challenge:
      'Bearer resource_metadata="https://acme.cpsdesk.test/.well-known/oauth-protected-resource/api/mcp", scope="whoami"',
    get: 405,
    badOrigin: 403,
  };
  const disabled = {
    ...excluded,
    token: 404,
    revoke: 404,
    consent: 404,
    management: 404,
    oldBearer: 404,
    refresh: 404,
  };
  const rows = targets.map((target) => ({
    target,
    issuer,
    release: structuredClone(release),
    routes: structuredClone(release.pilot ? enabled : disabled),
    health: { status: 200, body: { status: "ok", database: "up" } },
    control: { issuer: "https://beta.cpsdesk.test", ...excluded },
  }));
  return { manifest, rows };
}

function verify({ manifest, rows }, status, mode = "fleet") {
  const folder = mkdtempSync(join(tmpdir(), "mcp-check-"));
  const path = join(folder, "manifest.json");
  writeFileSync(path, JSON.stringify(manifest));
  try {
    return run([mode, path], rows, status);
  } finally {
    unlinkSync(path);
    rmdirSync(folder);
  }
}

for (const mode of ["off", "static", "cimd"]) {
  test(`matches both targets in ${mode} mode regardless of order`, () => {
    const evidence = snapshot(mode);
    evidence.rows.reverse();
    verify(evidence, 0);
  });
}

test("requires complete coverage of distinct named targets", () => {
  const data = snapshot();
  data.rows.pop();
  verify(data, 2);
  data.rows.push(data.rows[0]);
  verify(data, 2);
  data.manifest.targets = ["api-a", "api-a"];
  verify(data, 2);
});

test("rejects unsafe profiles even if all replicas agree", () => {
  for (const change of [
    { pilot: false, cimd: true },
    { pilot: "false" },
    { demoMode: true },
    { agencies: [] },
    { agencies: ["demo"] },
    { agencies: ["acme", "beta"] },
    { api: "latest" },
    { cookieVersion: "" },
  ]) {
    const data = snapshot();
    Object.assign(data.manifest.release, change);
    for (const row of data.rows) Object.assign(row.release, change);
    verify(data, 2);
  }
});

test("rejects a control identical to the pilot and malformed hostnames", () => {
  for (const change of [{ control: "acme" }, { domain: "test.invalid/path" }, { agency: "demo" }]) {
    const data = snapshot();
    Object.assign(data.manifest, change);
    verify(data, 2);
  }
});

test("reports each divergent section without printing observed values", () => {
  const data = snapshot();
  const row = data.rows[1];
  row.health.body.database = "down";
  row.release.redis = "private-marker";
  row.routes.server.body.registration_endpoint = "private-marker";
  row.control.post = 401;
  assert.match(verify(data, 1), /row 2 release row 2 health row 2 routes row 2 control/);
});

test("catches an individual mismatch in each release field", () => {
  for (const key of Object.keys(snapshot().manifest.release)) {
    const data = snapshot();
    delete data.rows[0].release[key];
    verify(data, 1);
  }
});

test("rejects changes in either metadata alias, trust, scope, S256 or anonymous behavior", () => {
  for (const change of [
    { root: {} },
    { scoped: {} },
    { challenge: "private-marker" },
    { post: 200 },
    { get: 200 },
    { badOrigin: 401 },
  ]) {
    const data = snapshot();
    Object.assign(data.rows[0].routes, change);
    verify(data, 1);
  }
  for (const change of [
    { issuer: "https://beta.cpsdesk.test" },
    { scopes_supported: ["whoami", "other"] },
    { code_challenge_methods_supported: ["plain"] },
    { client_id_metadata_document_supported: true },
    { registration_endpoint: "private-marker" },
  ]) {
    const data = snapshot();
    Object.assign(data.rows[0].routes.server.body, change);
    verify(data, 1);
  }
});

test("requires shutdown evidence including existing credentials and no HTML fallback", () => {
  for (const key of Object.keys(snapshot("off").rows[0].routes)) {
    const data = snapshot("off");
    delete data.rows[0].routes[key];
    verify(data, 1);
  }
});

test("rejects incomplete, unexpected and malformed input without echoing it", () => {
  const data = snapshot();
  data.rows[0].cookie = "private-marker";
  verify(data, 2);
  const invalid = ["private-marker", null, [], [{}], [{ baselineUs: 0, mixedUs: 1 }]];
  for (const input of invalid) {
    run(["portal"], input, 2);
  }
  run(["fleet"], [], 2);
});

test("accepts equality and holds one microsecond above either paired limit", () => {
  const cases = [
    [15000, 25000],
    [60000, 72000],
  ];
  for (const [baselineUs, mixedUs] of cases) {
    run(["portal"], [{ baselineUs, mixedUs }], 0);
    run(["portal"], [{ baselineUs, mixedUs: mixedUs + 1 }], 1);
  }
});

test("Phase 6 pair two still fails after two later improvements", () => {
  const result = run(["portal"], read("mcp-portal.json"), 1);
  assert.equal(result.trim(), "HOLD pair 2 portal p95");
});

function week() {
  const { manifest } = snapshot();
  const rows = Array.from({ length: 7 }, (_, i) => ({
    date: `2025-01-0${i + 1}`,
    release: structuredClone(manifest.release),
    peak: i === 2,
    portalReads: 100,
    successfulReads: 99,
    mcpRequests: 1000,
    unexpectedErrors: 4,
    unexpectedThrottles: 9,
    securityViolations: 0,
    auditGaps: 0,
    baselineUs: 15000,
    mixedUs: 25000,
  }));
  return { manifest, rows };
}

test("requires a full contiguous week and a peak for the observation comparison", () => {
  verify(week(), 0, "observe");
  for (const index of [0, 2, 6]) {
    const data = week();
    data.rows.splice(index, 1);
    verify(data, 1, "observe");
  }
  const data = week();
  data.rows[2].peak = false;
  assert.match(verify(data, 1, "observe"), /peak coverage/);
  data.rows[2].date = data.rows[1].date;
  assert.match(verify(data, 1, "observe"), /continuity/);
});

test("a single bad day holds the entire review, including exact error and throttle limits", () => {
  for (const change of [
    { successfulReads: 98 },
    { unexpectedErrors: 5 },
    { unexpectedThrottles: 10 },
    { securityViolations: 1 },
    { auditGaps: 1 },
    { mixedUs: 25001 },
    { portalReads: 99 },
    { release: { cookieVersion: "private-marker" } },
  ]) {
    const data = week();
    Object.assign(data.rows[1], change);
    assert.match(verify(data, 1, "observe"), /day 2/);
  }
});

test("rejects malformed or incomplete observation records and impossible totals", () => {
  for (const change of [
    { date: "2025-02-30" },
    { date: "2999-01-01" },
    { successfulReads: 101 },
    { unexpectedErrors: -1 },
    { unexpectedThrottles: 997 },
    { portalReads: 1.5 },
    { peak: "false" },
    { auditGaps: undefined },
    { extra: "private-marker" },
  ]) {
    const data = week();
    Object.assign(data.rows[3], change);
    verify(data, 2, "observe");
  }
});

function group(mode) {
  const { manifest, rows } = snapshot(mode);
  manifest.cohort = [manifest.agency, "west"];
  delete manifest.agency;
  manifest.release.agencies = [...manifest.cohort];
  for (const row of rows) row.release = structuredClone(manifest.release);
  const west = JSON.parse(
    JSON.stringify(rows).replaceAll("acme.cpsdesk.test", "west.cpsdesk.test"),
  );
  return { manifest, rows: [...rows, ...west] };
}

test("compares every cohort member in each mode without widening the first pilot", () => {
  for (const mode of ["off", "static", "cimd"]) {
    const data = group(mode);
    verify(data, 0, "cohort");
    verify(data, 2, "fleet");
  }
});

test("rejects missing, duplicate and foreign rows even with the correct total", () => {
  const data = group("static");
  data.rows[3].target = data.rows[2].target;
  verify(data, 2, "cohort");
  data.rows[3].issuer = data.rows[1].issuer;
  verify(data, 2, "cohort");
  data.rows[3].issuer = "https://unknown.cpsdesk.test";
  verify(data, 2, "cohort");
  data.rows.pop();
  verify(data, 2, "cohort");
});

test("requires an exact roster and issuer-specific metadata after expansion", () => {
  for (const agency of ["demo", "acme", "beta", "*"]) {
    const data = group("static");
    data.manifest.cohort[1] = agency;
    data.manifest.release.agencies[1] = agency;
    verify(data, 2, "cohort");
  }
  const data = group("cimd");
  data.rows[2].routes.scoped = data.rows[0].routes.scoped;
  assert.match(verify(data, 1, "cohort"), /agency 2 row 1 routes/);
  data.manifest.release.agencies.pop();
  verify(data, 2, "cohort");
});

function cohortWeek(mode = "static") {
  const { manifest } = group(mode);
  const rows = manifest.cohort.map((agency) => {
    const days = week().rows;
    for (const day of days) day.release = structuredClone(manifest.release);
    return { agency, days };
  });
  return { manifest, rows };
}

test("checks a shared observation window for every expanded agency in either enabled mode", () => {
  for (const mode of ["static", "cimd"]) {
    const data = cohortWeek(mode);
    data.rows.reverse();
    verify(data, 0, "observe");
    data.rows[0].days[2].unexpectedErrors = 5;
    assert.match(verify(data, 1, "observe"), /agency 2 day 3 errors/);
  }
  verify(cohortWeek("off"), 2, "observe");
});

test("rejects pooled, missing, duplicate and unapproved agencies during observation", () => {
  const { manifest, rows } = cohortWeek();
  for (const observations of [
    rows[0].days,
    rows.slice(1),
    [rows[0], rows[0]],
    [rows[0], { ...rows[1], agency: "private-marker" }],
    [...rows, rows[1]],
  ])
    verify({ manifest, rows: observations }, 2, "observe");
});

test("holds mismatched dates, sparse days and per-agency release drift", () => {
  const data = cohortWeek();
  const days = data.rows[1].days;
  days.forEach((day) => {
    day.date = day.date.replace("2025", "2024");
  });
  assert.match(verify(data, 1, "observe"), /agency 2 window/);
  days[0].mcpRequests = 99;
  days[1].release.agencies.pop();
  const result = verify(data, 1, "observe");
  assert.match(result, /agency 2 day 1 sparse evidence/);
  assert.match(result, /agency 2 day 2 release/);
});

test("enforces the 75 ms absolute portal p95 even when the paired change passes", () => {
  run(["portal"], [{ baselineUs: 75000, mixedUs: 75000 }], 0);
  for (const baselineUs of [75001, 115540]) {
    assert.match(run(["portal"], [{ baselineUs, mixedUs: 40010 }], 1), /pair 1 baseline p95/);
  }
  assert.match(run(["portal"], [{ baselineUs: 75000, mixedUs: 75001 }], 1), /pair 1 mixed p95/);
});

test("holds an observation when either portal window exceeds the absolute limit", () => {
  const data = week();
  Object.assign(data.rows[0], { baselineUs: 115540, mixedUs: 40010 });
  assert.match(verify(data, 1, "observe"), /day 1 baseline p95/);
  const group = cohortWeek();
  Object.assign(group.rows[1].days[2], { baselineUs: 75000, mixedUs: 75001 });
  assert.match(verify(group, 1, "observe"), /agency 2 day 3 mixed p95/);
});
