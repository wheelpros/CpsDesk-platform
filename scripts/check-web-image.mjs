import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { setTimeout as wait } from "node:timers/promises";

/*
 * Starts a built web image with and without a Microsoft Clarity project and
 * checks what it allows: node scripts/check-web-image.mjs <image>
 */
const CLARITY = "https://*.clarity.ms";
const CASES = [
  { setting: "", project: "", answer: "" },
  { setting: "abc123test", project: "abc123test", answer: "abc123test" },
  // Text is shown only for exactly "true".
  {
    setting: "abc123test",
    showText: "true",
    project: "abc123test",
    answer: "abc123test show-text",
  },
  { setting: "abc123test", showText: "yes", project: "abc123test", answer: "abc123test" },
  // A mistyped ID can't add sources of its own to the policy.
  { setting: "abc; script-src *", project: "", answer: "" },
];

const image = process.argv[2];
assert.ok(image, "Name the image to check.");

const sources = (policy, directive) =>
  policy
    .split("; ")
    .find((rule) => rule.startsWith(`${directive} `))
    ?.split(" ") ?? [];

const docker = (...args) => execFileSync("docker", args, { encoding: "utf8" }).trim();

async function answerOf(origin) {
  for (let attempt = 0; attempt < 40; attempt++) {
    const response = await fetch(`${origin}/clarity-project`).catch(() => null);
    if (response) return response;
    await wait(250);
  }
  throw new Error("The web image didn't start.");
}

for (const { setting, showText = "", project, answer } of CASES) {
  const env = [`CLARITY_PROJECT_ID=${setting}`, `CLARITY_SHOW_TEXT=${showText}`];
  const flags = env.flatMap((variable) => ["-e", variable]);
  const container = docker("run", "-d", "--rm", "-p", "127.0.0.1::8080", ...flags, image);
  try {
    const response = await answerOf(`http://${docker("port", container, "8080/tcp")}`);
    const policy = response.headers.get("content-security-policy") ?? "";
    assert.equal(await response.text(), answer);
    assert.ok(sources(policy, "script-src").includes("'self'"));
    assert.equal(sources(policy, "script-src").includes(CLARITY), project !== "");
    assert.equal(sources(policy, "connect-src").includes(CLARITY), project !== "");
    // Clarity's image sets an advertising cookie, so it stays blocked everywhere.
    assert.ok(!sources(policy, "img-src").includes(CLARITY));
    assert.ok(!policy.includes("script-src *"));
  } finally {
    docker("stop", container);
  }
  console.log(`${env.join(" ")}: ok`);
}
