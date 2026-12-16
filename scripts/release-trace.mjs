// Compare sanitized records offline. Never query a registry or print submitted values.
import { readFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import { digest, fields, requireEvidence } from "./mcp-evidence.mjs";

function validateRelease(record) {
  fields(record, "revision api web config");
  requireEvidence(typeof record.revision === "string" && /^[0-9a-f]{40}$/.test(record.revision));
  for (const value of [record.api, record.web, record.config]) {
    requireEvidence(typeof value === "string" && digest.test(value));
  }
  requireEvidence(record.api !== record.web);
}

function compare(plan, observations) {
  fields(plan, "targets candidate rollback");
  const { targets, candidate, rollback } = plan;
  requireEvidence(Array.isArray(targets) && targets.length > 0);
  requireEvidence(targets.every((id) => typeof id === "string" && /^[a-z0-9-]{1,63}$/.test(id)));
  validateRelease(candidate);
  validateRelease(rollback);
  requireEvidence(
    candidate.api !== rollback.api ||
      candidate.web !== rollback.web ||
      candidate.config !== rollback.config,
  );

  const remaining = new Set(targets);
  requireEvidence(remaining.size === targets.length && Array.isArray(observations));
  const failures = new Set();
  for (const row of observations) {
    fields(row, "target running retained");
    requireEvidence(remaining.delete(row.target));
    validateRelease(row.running);
    validateRelease(row.retained);
    if (!isDeepStrictEqual(row.running, candidate)) failures.add("candidate mismatch");
    if (!isDeepStrictEqual(row.retained, rollback)) failures.add("rollback mismatch");
  }
  requireEvidence(remaining.size === 0);
  return failures;
}

try {
  const [, , path, ...extra] = process.argv;
  requireEvidence(path && !extra.length);
  const failures = compare(
    JSON.parse(readFileSync(path, "utf8")),
    JSON.parse(readFileSync(0, "utf8")),
  );
  if (failures.size) {
    console.error("HOLD", ...failures);
    process.exitCode = 1;
  } else {
    console.log(
      "Running and retained records match the plan. Provenance and approval require independent review.",
    );
  }
} catch {
  console.error("HOLD invalid or incomplete release evidence");
  process.exitCode = 2;
}
