import { expect, it } from "vitest";
import {
  PAGE_SCOPES,
  READ_SCOPES,
  SHARED_SCOPES,
  WRITE_SCOPES,
  accountPageChanges,
  accountPageReads,
} from "@cpsdesk/contracts";
import { discoveredTools } from "../../support/mcp/discovery";
import { mcpFixture } from "../../support/mcp/fixture";
import { staffConnection } from "../../support/mcp/staff-reads";

const fixture = mcpFixture(false, true, true, true, false, true, false, false, false, false, true);

it("starts with only the switches the page tools build on, and leaves out the client tools", async () => {
  const send = await staffConnection(fixture, [
    ...READ_SCOPES,
    ...WRITE_SCOPES,
    ...SHARED_SCOPES,
    ...PAGE_SCOPES,
  ]);
  const names = (await discoveredTools(send)).map((tool) => tool.name);
  expect(names).toContain("list_staff");
  for (const name of Object.keys({ ...accountPageReads, ...accountPageChanges }))
    expect(names).not.toContain(name);
});
