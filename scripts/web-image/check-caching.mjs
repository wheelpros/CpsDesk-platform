import assert from "node:assert/strict";
import { withWebImage } from "./run-image.mjs";

/*
 * Checks what browsers may keep from a built web image, so that a release
 * never leaves someone with a blank page: node scripts/web-image/check-caching.mjs <image>
 */
const image = process.argv[2];
assert.ok(image, "Name the image to check.");

const ONE_YEAR = "public, max-age=31536000, immutable";
const CHECK_EVERY_TIME = "no-cache";

await withWebImage(image, [], async (origin) => {
  async function expectAnswer(path, { status, caching }) {
    const response = await fetch(origin + path);
    assert.equal(response.status, status, path);
    assert.equal(response.headers.get("cache-control"), caching, path);
    console.log(`${path}: ok`);
    return response;
  }

  const home = await expectAnswer("/", { status: 200, caching: CHECK_EVERY_TIME });
  const html = await home.text();
  const builtFiles = html.match(/\/assets\/[^"]+/g) ?? [];
  assert.ok(builtFiles.length > 0, "The page names no built files.");
  for (const path of builtFiles) await expectAnswer(path, { status: 200, caching: ONE_YEAR });

  for (const path of ["/index.html", "/sign-in", "/projects/42", "/theme-init.js"])
    await expectAnswer(path, { status: 200, caching: CHECK_EVERY_TIME });

  // A file of an earlier release: gone, and not something to remember.
  const gone = await expectAnswer("/assets/index-earlier.js", { status: 404, caching: "no-store" });
  assert.notEqual(await gone.text(), html);

  const unchanged = await fetch(`${origin}/sign-in`, {
    headers: { "If-None-Match": home.headers.get("etag") },
  });
  assert.equal(unchanged.status, 304, "An unchanged page is downloaded again.");
});
