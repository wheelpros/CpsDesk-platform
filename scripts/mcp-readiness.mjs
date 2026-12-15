import { readFileSync } from "node:fs";
import {
  requireEvidence,
  fleet,
  cohort,
  portal,
  observeCohort,
  observation,
} from "./mcp-evidence.mjs";
import { rollout } from "./mcp-rollout.mjs";

function compare(mode, path, rows) {
  if (mode === "portal") {
    requireEvidence(!path);
    return portal(rows);
  }
  requireEvidence(path && ["fleet", "observe", "cohort", "rollout"].includes(mode));
  const manifest = JSON.parse(readFileSync(path, "utf8"));
  if (mode === "rollout") return rollout(manifest, rows);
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
