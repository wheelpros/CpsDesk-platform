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

function profile(manifest) {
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
  requireEvidence(equal(agencies, [agency]) || (!pilot && equal(agencies, [])));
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

function fleet(manifest, rows) {
  const issuer = profile(manifest);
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

// Compare each matched pair in integer microseconds. No averaging or rounding at the boundary.
function portal(pairs) {
  requireEvidence(Array.isArray(pairs) && pairs.length > 0);
  const failures = [];
  for (const [index, pair] of pairs.entries()) {
    fields(pair, "baselineUs mixedUs");
    const { baselineUs, mixedUs } = pair;
    for (const value of [baselineUs, mixedUs]) {
      requireEvidence(Number.isSafeInteger(value) && value > 0);
    }
    const delta = mixedUs - baselineUs;
    if (delta > 10000 && 5n * BigInt(delta) > BigInt(baselineUs)) {
      failures.push(`pair ${index + 1} portal p95`);
    }
  }
  return failures;
}

try {
  const [, , mode, path, ...extra] = process.argv;
  requireEvidence(!extra.length && ((mode === "fleet" && path) || (mode === "portal" && !path)));
  const observations = JSON.parse(readFileSync(0, "utf8"));
  const failures =
    mode === "portal"
      ? portal(observations)
      : fleet(JSON.parse(readFileSync(path, "utf8")), observations);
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
