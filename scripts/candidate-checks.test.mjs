import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const revision = "a".repeat(40);
const success = { status: "completed", conclusion: "success" };
function run(workflowName, databaseId, names) {
  const url = `https://github.com/wheelpros/CpsDesk-platform/actions/runs/${databaseId}`;
  return {
    url,
    ...success,
    workflowName,
    databaseId,
    headBranch: "main",
    event: "push",
    headSha: revision,
    jobs: names.map((name, i) => ({
      name,
      ...success,
      databaseId: i + 10,
      url: `${url}/job/${i + 10}`,
    })),
  };
}
function check(t, edit, expected = 1) {
  const ci = run("CI", 1, [
    "Compose file",
    "Secret scan",
    "Docker images (api)",
    "Docker images (web)",
    "Docker images (connect)",
    "OAuth consent and MCP readiness",
    "Lint, types and tests",
    ...[4, 3, 2, 1].map((i) => `End-to-end (Arabic and English, part ${i} of 4)`),
  ]);
  const codeql = run("CodeQL", 2, ["analyze"]);
  edit(ci, codeql);
  const folder = mkdtempSync(join(tmpdir(), "candidate-"));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  const files = [ci, codeql].map((value, i) => {
    const path = join(folder, i + ".json");
    writeFileSync(path, JSON.stringify(value));
    return path;
  });
  const script = fileURLToPath(new URL("./candidate-checks.mjs", import.meta.url));
  const result = spawnSync(process.execPath, [script, revision, ...files], { encoding: "utf8" });
  assert.equal(result.status, expected, result.stderr);
  if (expected) assert.match(result.stderr, /HOLD/);
  else assert.match(result.stdout, /CI 1 and CodeQL 2/);
}
test("matches complete main push runs regardless of job order", (t) => check(t, () => {}, 0));
test("rejects a different build, PR, schedule or reused run", (t) => {
  check(t, (ci) => (ci.headSha = "b".repeat(40)));
  check(t, (ci) => (ci.event = "pull_request"));
  check(t, (_, q) => (q.event = "schedule"));
  check(t, (_, q) => (q.databaseId = 1));
  check(t, (_, q) => (q.headBranch = "feature"));
});
test("holds on incomplete, failed, skipped or changed checks", (t) => {
  check(t, (ci) => (ci.status = "in_progress"));
  check(t, (_, q) => (q.jobs[0].conclusion = "failure"));
  check(t, (ci) => (ci.jobs[4].conclusion = "skipped"));
  check(t, (ci) => ci.jobs.pop());
  check(t, (ci) => (ci.jobs[6] = ci.jobs[7]));
  check(t, (ci) => ci.jobs.push({ name: "new", ...success }));
  check(t, (ci) => (ci.jobs = null), 2);
});
test("rejects another repository and jobs from unrelated runs", (t) => {
  check(t, (ci) => (ci.url = ci.url.replace("wheelpros", "fork")));
  check(t, (ci, q) => (ci.jobs[0].url = q.jobs[0].url));
  check(t, (ci) => (ci.jobs[1] = { ...ci.jobs[0], name: ci.jobs[1].name }));
});
