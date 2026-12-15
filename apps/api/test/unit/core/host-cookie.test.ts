import { expect, it } from "vitest";
import { hostCookieName } from "../../../src/core/auth/sessions/session-cookie";

it("ties cookies to one agency's host in production only", () => {
  expect(hostCookieName({ NODE_ENV: "production" }, "cps_google")).toBe("__Host-cps_google");
  expect(hostCookieName({ NODE_ENV: "development" }, "cps_google")).toBe("cps_google");
});
