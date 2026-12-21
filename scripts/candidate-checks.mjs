// Offline review of two GitHub CLI run exports. Keep this list aligned with ci.yml and codeql.yml.
import { readFileSync } from "node:fs";

const ci = [
  "Lint, types and tests",
  "OAuth consent and MCP readiness",
  "Secret scan",
  "Docker images (api)",
  "Docker images (web)",
  "Docker images (connect)",
  "Compose file",
  ...[1, 2, 3, 4].map((part) => `End-to-end (Arabic and English, part ${part} of 4)`),
];

function passed(result) {
  return result.status === "completed" && result.conclusion === "success";
}

function review(run, workflow, expected, revision) {
  const gaps = [];
  if (
    run.workflowName !== workflow ||
    run.headBranch !== "main" ||
    run.event !== "push" ||
    run.headSha !== revision ||
    !Number.isSafeInteger(run.databaseId) ||
    run.databaseId <= 0 ||
    run.url !== `https://github.com/wheelpros/CpsDesk-platform/actions/runs/${run.databaseId}`
  ) {
    return [workflow + " source mismatch"];
  }
  if (!passed(run)) gaps.push(workflow + " run incomplete or unsuccessful");
  if (!Array.isArray(run.jobs)) throw new Error();
  if (
    run.jobs.length !== expected.length ||
    new Set(run.jobs.map((job) => job.databaseId)).size !== expected.length
  )
    gaps.push(workflow + " job inventory changed");
  for (const name of expected) {
    const matches = run.jobs.filter((job) => job.name === name);
    const [job] = matches;
    if (
      matches.length !== 1 ||
      !passed(job) ||
      !Number.isSafeInteger(job.databaseId) ||
      job.databaseId <= 0 ||
      job.url !== `${run.url}/job/${job.databaseId}`
    )
      gaps.push(name);
  }
  return gaps;
}

try {
  const [revision, ciPath, analysisPath, ...extra] = process.argv.slice(2);
  if (!/^[0-9a-f]{40}$/.test(revision) || extra.length) throw new Error();
  const build = JSON.parse(readFileSync(ciPath, "utf8"));
  const analysis = JSON.parse(readFileSync(analysisPath, "utf8"));
  const gaps = [
    ...review(build, "CI", ci, revision),
    ...review(analysis, "CodeQL", ["analyze"], revision),
  ];
  if (build.databaseId === analysis.databaseId) gaps.push("duplicate run");
  if (gaps.length) {
    console.error("HOLD", gaps.join(", "));
    process.exitCode = 1;
  } else {
    console.log(
      `Matched ${revision} with CI ${build.databaseId} and CodeQL ${analysis.databaseId}. Release decision remains separate.`,
    );
  }
} catch {
  console.error("HOLD invalid candidate or run exports");
  process.exitCode = 2;
}
