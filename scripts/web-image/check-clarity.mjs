import assert from "node:assert/strict";
import { withWebImage } from "./run-image.mjs";

/*
 * Starts a built web image with and without a Microsoft Clarity project and
 * checks what it allows: node scripts/web-image/check-clarity.mjs <image>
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

for (const { setting, showText = "", project, answer } of CASES) {
  const env = [`CLARITY_PROJECT_ID=${setting}`, `CLARITY_SHOW_TEXT=${showText}`];
  await withWebImage(image, env, async (origin) => {
    const response = await fetch(`${origin}/clarity-project`);
    const policy = response.headers.get("content-security-policy") ?? "";
    assert.equal(await response.text(), answer);
    assert.ok(sources(policy, "script-src").includes("'self'"));
    assert.equal(sources(policy, "script-src").includes(CLARITY), project !== "");
    assert.equal(sources(policy, "connect-src").includes(CLARITY), project !== "");
    // Clarity's image sets an advertising cookie, so it stays blocked everywhere.
    assert.ok(!sources(policy, "img-src").includes(CLARITY));
    assert.ok(!policy.includes("script-src *"));
  });
  console.log(`${env.join(" ")}: ok`);
}
