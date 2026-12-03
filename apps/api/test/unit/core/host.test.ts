import { describe, expect, it } from "vitest";
import { agencySubdomainFromHost } from "../../../src/core/tenancy/host";

const BASE = "cpsdesk.com";

describe("agencySubdomainFromHost", () => {
  it.each([
    ["acme.cpsdesk.com", "acme"],
    ["ACME.CpsDesk.com", "acme"],
    ["acme.cpsdesk.com:443", "acme"],
    ["acme.cpsdesk.com.", "acme"],
    ["my-agency.cpsdesk.com", "my-agency"],
  ])("reads %s as %s", (host, expected) => {
    expect(agencySubdomainFromHost(host, BASE)).toBe(expected);
  });

  it.each([
    [undefined],
    [""],
    ["cpsdesk.com"],
    ["a.b.cpsdesk.com"],
    ["acme.evil.com"],
    ["acmecpsdesk.com"],
    ["acme.cpsdesk.com.evil.com"],
    ["-acme.cpsdesk.com"],
    ["ac_me.cpsdesk.com"],
  ])("rejects %s", (host) => {
    expect(agencySubdomainFromHost(host, BASE)).toBeNull();
  });
});
