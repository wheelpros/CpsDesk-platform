import { describe, expect, it } from "vitest";
import { describeBrowser } from "../../../../src/core/auth/devices/describe-browser";

const WINDOWS = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko)";
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15";

describe("naming a browser", () => {
  it.each([
    [`${WINDOWS} Chrome/131.0.0.0 Safari/537.36`, "Chrome", "Windows"],
    [`${WINDOWS} Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0`, "Edge", "Windows"],
    [`${IPHONE} (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1`, "Safari", "iPhone"],
    [`${IPHONE} (KHTML, like Gecko) CriOS/131.0 Mobile/15E148 Safari/604.1`, "Chrome", "iPhone"],
    ["Mozilla/5.0 (Android 15; Mobile; rv:133.0) Gecko/133.0 Firefox/133.0", "Firefox", "Android"],
    ["curl/8.9.1", null, null],
    [null, null, null],
  ])("reads %s", (userAgent, browser, system) => {
    expect(describeBrowser(userAgent)).toEqual({ browser, system });
  });
});
