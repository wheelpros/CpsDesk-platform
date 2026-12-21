import { expect, it } from "vitest";
import { ineffectiveSwitches, switchedOn } from "../../../src/modules/oauth/mcp-switches";

const ready = {
  MCP_PILOT: true,
  MCP_CORE_READS: true,
  MCP_STAFF_READS: true,
  MCP_CONFIRMED_CHANGES: true,
  MCP_SHARED_CHANGES: true,
};

it("turns a switch on only together with everything it builds on", () => {
  expect(switchedOn({ ...ready, MCP_TEAM_FORMS: true }, "MCP_TEAM_FORMS")).toBe(true);
  expect(switchedOn({ MCP_TEAM_FORMS: true }, "MCP_TEAM_FORMS")).toBe(false);
  expect(switchedOn({ ...ready, MCP_STAFF_READS: false }, "MCP_CLIENT_ACCOUNTS")).toBe(false);
  expect(switchedOn(undefined, "MCP_CORE_READS")).toBe(false);
});

it("names every switch that is set without what it builds on", () => {
  expect(ineffectiveSwitches({})).toEqual([]);
  expect(ineffectiveSwitches({ ...ready, MCP_ADMIN_CHANGES: true })).toEqual([]);
  expect(ineffectiveSwitches({ ...ready, MCP_CORE_READS: false })).toEqual([
    { name: "MCP_STAFF_READS", missing: ["MCP_CORE_READS"] },
    { name: "MCP_CONFIRMED_CHANGES", missing: ["MCP_CORE_READS"] },
    { name: "MCP_SHARED_CHANGES", missing: ["MCP_CORE_READS"] },
  ]);
  expect(ineffectiveSwitches({ MCP_TEAM_FORMS: true, MCP_PUBLIC_INQUIRIES: true })).toEqual([
    {
      name: "MCP_TEAM_FORMS",
      missing: [
        "MCP_PILOT",
        "MCP_CORE_READS",
        "MCP_STAFF_READS",
        "MCP_CONFIRMED_CHANGES",
        "MCP_SHARED_CHANGES",
      ],
    },
    { name: "MCP_PUBLIC_INQUIRIES", missing: ["MCP_PILOT"] },
  ]);
});

it("reports missing directory prerequisites without opening other areas", () => {
  const gateway = { MCP_GATEWAY: true };
  expect(ineffectiveSwitches(gateway)).toEqual([
    { name: "MCP_GATEWAY", missing: ["MCP_PILOT", "MCP_OAUTH_CIMD"] },
  ]);
  expect(switchedOn({ ...gateway, MCP_OAUTH_CIMD: true }, "MCP_GATEWAY")).toBe(false);
  const enabled = { ...gateway, MCP_OAUTH_CIMD: true, MCP_PILOT: true };
  expect(switchedOn(enabled, "MCP_GATEWAY")).toBe(true);
  expect(switchedOn(enabled, "MCP_CORE_READS")).toBe(false);
  expect(ineffectiveSwitches(enabled)).toEqual([]);
});
