// Offline comparison only. Never fetch a URL, read deployment variables or echo the input.
import { readFileSync } from "node:fs";
import { isDeepStrictEqual as equal } from "node:util";

const label = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
const digest = /^sha256:[0-9a-f]{64}$/;

function requireEvidence(condition) {
  if (!condition) throw new Error("Invalid evidence");
}

function fields(value, names) {
  requireEvidence(equal(Object.keys(value).sort(), names.split(" ").sort()));
}

function profile(manifest, roster = [manifest.agency]) {
  fields(manifest, "targets domain agency control release");
  const { targets, domain, agency, control, release } = manifest;
  requireEvidence(Array.isArray(targets) && targets.length > 0);
  requireEvidence(new Set(targets).size === targets.length);
  const parts = domain.split(".");
  requireEvidence(parts.length >= 2 && domain.length + agency.length + 1 <= 253);
  requireEvidence(domain.length + control.length + 1 <= 253 && agency !== control);
  requireEvidence(agency !== "demo");
  fields(release, "api web config cookieVersion postgres redis pilot cimd agencies demoMode");
  const { api, web, config, cookieVersion, postgres, redis, pilot, cimd, agencies } = release;
  for (const id of [...targets, ...parts, agency, control, cookieVersion, postgres, redis]) {
    requireEvidence(typeof id === "string" && label.test(id));
  }
  for (const hash of [api, web, config]) {
    requireEvidence(typeof hash === "string" && digest.test(hash));
  }
  requireEvidence([pilot, cimd].every((flag) => typeof flag === "boolean"));
  requireEvidence(release.demoMode === false && (!cimd || pilot));
  // An empty enabled allowlist falls back to demo. Emergency shutdown retains the reviewed list.
  requireEvidence(
    equal(agencies, roster) || (!pilot && roster.length === 1 && equal(agencies, [])),
  );
  return `https://${agency}.${domain}`;
}

function discovery(issuer, cimd) {
  const resource = {
    resource: issuer + "/api/mcp",
    authorization_servers: [issuer],
    scopes_supported: ["whoami"],
    bearer_methods_supported: ["header"],
  };
  const server = {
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
    ...(cimd && { client_id_metadata_document_supported: true }),
  };
  return {
    server: { status: 200, body: server },
    root: { status: 200, body: resource },
    scoped: { status: 200, body: resource },
    post: 401,
    challenge: `Bearer resource_metadata="${issuer}/.well-known/oauth-protected-resource/api/mcp", scope="whoami"`,
    get: 405,
    badOrigin: 403,
  };
}

const excluded = { server: 404, root: 404, scoped: 404, post: 404, authorize: 404, html: false };
const disabled = {
  ...excluded,
  token: 404,
  revoke: 404,
  consent: 404,
  management: 404,
  oldBearer: 404,
  refresh: 404,
};

function fleet(manifest, rows, roster) {
  const issuer = profile(manifest, roster);
  const { release, targets, control, domain } = manifest;
  requireEvidence(Array.isArray(rows));
  requireEvidence(equal(rows.map((row) => row.target).sort(), [...targets].sort()));
  const routes = release.pilot ? discovery(issuer, release.cimd) : disabled;
  const health = { status: 200, body: { status: "ok", database: "up" } };
  const failures = [];
  for (const [index, row] of rows.entries()) {
    fields(row, "target release health issuer routes control");
    const check = (ok, name) => {
      if (!ok) failures.push(`row ${index + 1} ${name}`);
    };
    check(equal(row.release, release), "release");
    check(equal(row.health, health), "health");
    check(row.issuer === issuer && equal(row.routes, routes), "routes");
    check(equal(row.control, { issuer: `https://${control}.${domain}`, ...excluded }), "control");
  }
  return failures;
}

// Expansion is an explicit, separate comparison. Keep the first pilot single-agency.
function reviewedCohort(manifest) {
  fields(manifest, "targets domain cohort control release");
  const { cohort: roster, ...base } = manifest;
  requireEvidence(Array.isArray(roster) && roster.length >= 2 && roster.length <= 100);
  requireEvidence(new Set(roster).size === roster.length);
  return { roster, base };
}

function cohort(manifest, rows) {
  const { roster, base } = reviewedCohort(manifest);
  requireEvidence(Array.isArray(rows) && rows.length === base.targets.length * roster.length);
  const failures = [];
  for (const [index, agency] of roster.entries()) {
    const selected = rows.filter((row) => row.issuer === `https://${agency}.${base.domain}`);
    for (const reason of fleet({ ...base, agency }, selected, roster)) {
      failures.push(`agency ${index + 1} ${reason}`);
    }
  }
  return failures;
}

// Compare each matched pair in integer microseconds. No averaging or rounding at the boundary.
function checkPortal({ baselineUs, mixedUs }, check) {
  for (const value of [baselineUs, mixedUs]) {
    requireEvidence(Number.isSafeInteger(value) && value > 0);
  }
  const delta = mixedUs - baselineUs;
  check(baselineUs <= 75000, "baseline p95");
  check(mixedUs <= 75000, "mixed p95");
  check(delta <= 10000 || 5n * BigInt(delta) <= BigInt(baselineUs), "portal p95");
}

function portal(pairs) {
  requireEvidence(Array.isArray(pairs) && pairs.length > 0);
  const failures = [];
  for (const [index, pair] of pairs.entries()) {
    fields(pair, "baselineUs mixedUs");
    checkPortal(pair, (ok, name) => {
      if (!ok) failures.push(`pair ${index + 1} ${name}`);
    });
  }
  return failures;
}

function observeCohort(manifest, rows) {
  const { roster, base } = reviewedCohort(manifest);
  requireEvidence(Array.isArray(rows) && rows.length === roster.length);
  const byAgency = new Map();
  for (const row of rows) {
    fields(row, "agency days");
    requireEvidence(roster.includes(row.agency) && !byAgency.has(row.agency));
    byAgency.set(row.agency, row.days);
  }
  const failures = [];
  let window;
  for (const [index, agency] of roster.entries()) {
    const days = byAgency.get(agency);
    const reasons = observation({ ...base, agency }, days, roster);
    const dates = days.map((day) => day.date);
    window ??= dates;
    if (!equal(dates, window)) reasons.push("window");
    for (const reason of reasons) failures.push(`agency ${index + 1} ${reason}`);
  }
  return failures;
}

function observation(manifest, days, roster) {
  profile(manifest, roster);
  requireEvidence(manifest.release.pilot && Array.isArray(days) && days.length > 0);
  const failures = [];
  const dayMs = 86400000;
  let last;
  for (const [index, day] of days.entries()) {
    fields(
      day,
      "date release peak portalReads successfulReads mcpRequests unexpectedErrors unexpectedThrottles securityViolations auditGaps baselineUs mixedUs",
    );
    const start = Date.parse(day.date);
    requireEvidence(
      typeof day.date === "string" && day.date === new Date(start).toISOString().slice(0, 10),
    );
    requireEvidence(typeof day.peak === "boolean" && start + dayMs <= Date.now());
    if (index > 0 && start !== last + dayMs) failures.push(`day ${index + 1} continuity`);
    last = start;
    const {
      portalReads,
      successfulReads,
      mcpRequests,
      unexpectedErrors,
      unexpectedThrottles,
      securityViolations,
      auditGaps,
    } = day;
    for (const value of [
      portalReads,
      successfulReads,
      mcpRequests,
      unexpectedErrors,
      unexpectedThrottles,
      securityViolations,
      auditGaps,
    ]) {
      requireEvidence(Number.isSafeInteger(value) && value >= 0);
    }
    requireEvidence(
      successfulReads <= portalReads && unexpectedErrors + unexpectedThrottles <= mcpRequests,
    );
    const check = (ok, name) => {
      if (!ok) failures.push(`day ${index + 1} ${name}`);
    };
    check(equal(day.release, manifest.release), "release");
    check(portalReads >= 100 && mcpRequests >= 100, "sparse evidence");
    check(100n * BigInt(successfulReads) >= 99n * BigInt(portalReads), "portal success");
    check(200n * BigInt(unexpectedErrors) < BigInt(mcpRequests), "errors");
    check(100n * BigInt(unexpectedThrottles) < BigInt(mcpRequests), "throttles");
    check(securityViolations === 0 && auditGaps === 0, "security or audit");
    checkPortal(day, check);
  }
  if (days.length < 7) failures.push("observation period");
  if (!days.some((day) => day.peak)) failures.push("peak coverage");
  return failures;
}

function compare(mode, path, rows) {
  if (mode === "portal") {
    requireEvidence(!path);
    return portal(rows);
  }
  requireEvidence(path && ["fleet", "observe", "cohort"].includes(mode));
  const manifest = JSON.parse(readFileSync(path, "utf8"));
  if (mode === "cohort") return cohort(manifest, rows);
  if (mode === "observe") {
    return Object.hasOwn(manifest, "cohort")
      ? observeCohort(manifest, rows)
      : observation(manifest, rows);
  }
  return fleet(manifest, rows);
}

try {
  const [, , mode, path, ...extra] = process.argv;
  requireEvidence(!extra.length);
  const failures = compare(mode, path, JSON.parse(readFileSync(0, "utf8")));
  if (failures.length) {
    console.error("HOLD", ...failures);
    process.exitCode = 1;
  } else {
    console.log("Evidence matches. Release approval remains separate.");
  }
} catch {
  console.error("HOLD: invalid or incomplete evidence. See docs/engineering/mcp-phase-7.md.");
  process.exitCode = 2;
}
