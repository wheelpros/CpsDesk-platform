import { snapshot, week, group } from "./mcp-test-support.mjs";
const revision = "a".repeat(40);
const fallback = { api: "sha256:" + "d".repeat(64), web: "sha256:" + "e".repeat(64) };
export const time = (hour) => new Date(Date.UTC(2025, 0, 1, hour)).toISOString();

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

export function prepare() {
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

export function disabled() {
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

export function pilot() {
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

export function metadata(enabled = true, client = "cpsdesk-chatgpt") {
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

export function days(manifest, from) {
  return week().rows.map((day, i) => ({
    ...day,
    date: time(from + 24 * i).slice(0, 10),
    release: structuredClone(manifest.release),
  }));
}

export function stable(enabled = true) {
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

export function expanded() {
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

export function handover(data) {
  const prior = data.manifest.stages.at(-1);
  const from = (Date.parse(data.rows.at(-1).end) - Date.parse(time(0))) / 3600000;
  const manifest = structuredClone(prior.manifest);
  return append(
    data,
    "7H",
    manifest,
    from,
    from + 8,
    "security privacy operations support alerts emergency archive limitations production",
    {
      release: structuredClone(manifest.release),
      application: "cpsdesk-chatgpt",
      priorDecisions: data.manifest.stages.map((item) => item.decision),
      fallback: structuredClone(fallback),
      nextShift: time(from + 7),
      nextReview: new Date(Date.now() + 86400000).toISOString(),
    },
  );
}
