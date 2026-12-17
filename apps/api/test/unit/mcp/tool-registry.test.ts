import { expect, it } from "vitest";
import type { AccessScope } from "@cpsdesk/contracts";
import { checkTools } from "../../../src/modules/mcp/registry/tool-registry";

const tool = (name: string, access: AccessScope | null) => ({ name, access, register() {} });
const whoami = tool("whoami", null);

it("accepts tools whose areas are exactly the released ones", () => {
  const tools = [
    whoami,
    tool("search_clients", "clients:read"),
    tool("get_client", "clients:read"),
  ];
  expect(checkTools(tools, ["clients:read"])).toBe(tools);
  expect(checkTools([whoami], [])).toHaveLength(1);
});

it("refuses a tool nobody can approve, an area without tools and a repeated name", () => {
  const clients = tool("search_clients", "clients:read");
  expect(() => checkTools([whoami, clients], [])).toThrow(/differ/);
  expect(() => checkTools([whoami], ["clients:read"])).toThrow(/differ/);
  expect(() => checkTools([whoami, clients], ["projects:read"])).toThrow(/differ/);
  expect(() => checkTools([whoami, whoami], [])).toThrow(/Duplicate/);
});
