import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const hash = (char) => "sha256:" + char.repeat(64);
const candidate = { revision: "a".repeat(40), api: hash("1"), web: hash("2"), config: hash("3") };
const rollback = { revision: "b".repeat(40), api: hash("4"), web: hash("2"), config: hash("5") };
const plan = { targets: ["one", "two"], candidate, rollback };
const rows = plan.targets.map((target) => ({ target, running: candidate, retained: rollback }));

function check(expected, observed, status) {
  const root = mkdtempSync(join(tmpdir(), "release-trace-"));
  try {
    const path = join(root, "plan.json");
    writeFileSync(path, JSON.stringify(expected));
    const script = fileURLToPath(new URL("./release-trace.mjs", import.meta.url));
    const result = spawnSync(process.execPath, [script, path], {
      input: JSON.stringify(observed),
      encoding: "utf8",
    });
    assert.equal(result.status, status, result.stderr);
    assert.doesNotMatch(result.stdout + result.stderr, /sensitive|sha256:/);
    if (status) assert.match(result.stderr, /HOLD/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

test("accepts reordered targets and an unchanged web image", () =>
  check(plan, rows.toReversed(), 0));
test("detects revision, component and configuration drift on any replica", () => {
  for (const field of ["revision", "api", "web", "config"]) {
    const running = { ...candidate, [field]: field === "revision" ? rollback.revision : hash("6") };
    check(plan, [rows[0], { ...rows[1], running }], 1);
  }
  check(plan, [{ ...rows[0], retained: candidate }, rows[1]], 1);
});
test("rejects missing, duplicate and unexpected targets", () => {
  check(plan, [rows[0]], 2);
  check(plan, [rows[0], rows[0]], 2);
  check(plan, [rows[0], { ...rows[1], target: "third" }], 2);
});
test("rejects tags, an identical fallback, malformed records and unreviewed fields", () => {
  check({ ...plan, rollback: candidate }, rows, 2);
  check({ ...plan, candidate: { ...candidate, web: "latest" } }, rows, 2);
  check(plan, [null], 2);
  check(plan, [{ ...rows[0], extra: "sensitive" }, rows[1]], 2);
});
