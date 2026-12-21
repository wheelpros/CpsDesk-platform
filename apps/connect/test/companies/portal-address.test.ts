import { expect, it } from "vitest";
import { hostFrom } from "../../src/companies/portal-address.js";

it.each([
  "cpsdesk.orbsai.com",
  "  cpsdesk.orbsai.com  ",
  "https://cpsdesk.orbsai.com",
  "HTTP://cpsdesk.orbsai.com",
  "cpsdesk.orbsai.com/",
  "cpsdesk.orbsai.com.",
  "cpsdesk.orbsai.com.:443",
  "CPSDESK.orbsai.com:443/x",
  "https://cpsdesk.orbsai.com/en/login?next=/home#top",
  "cpsdesk.orbsai.com?next=/home",
])("reads the hostname from %j", (address) => {
  expect(hostFrom(address)).toBe("cpsdesk.orbsai.com");
});

it.each([
  "",
  "https://",
  "orbsai",
  "cpsdesk orbsai.com",
  "ftp://cpsdesk.orbsai.com",
  "https://https://cpsdesk.orbsai.com",
  "https://cpsdesk.orbsai.com@evil.example",
  "cpsdesk.orbsai.com\\evil.example",
  "cpsdesk.orbsai.com:port",
  "cpsdesk.orbsai.com..",
  "https://127.0.0.1/",
  "[::1]:443",
  "https://localhost:3100",
  "portal.internal",
  "https://mcp.cpsdesk.com/mcp",
])("rejects %j", (address) => {
  expect(hostFrom(address)).toBeUndefined();
});
