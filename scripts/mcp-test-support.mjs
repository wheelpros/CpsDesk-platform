import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, unlinkSync, writeFileSync, rmdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const dir = import.meta.dirname;
export const read = (name) => readFileSync(join(dir, "fixtures", name), "utf8");

export function run(args, input, status) {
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

export function snapshot(mode = "static") {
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

export function verify({ manifest, rows }, status, mode = "fleet") {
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

export function week() {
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

export function group(mode) {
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

export function cohortWeek(mode = "static") {
  const { manifest } = group(mode);
  const rows = manifest.cohort.map((agency) => {
    const days = week().rows;
    for (const day of days) day.release = structuredClone(manifest.release);
    return { agency, days };
  });
  return { manifest, rows };
}
