import { expect, it } from "vitest";
import { z } from "zod";
import {
  ADMIN_SCOPES,
  FORM_DELETION_SCOPES,
  IMAGE_SCOPES,
  PAGE_SCOPES,
  READ_SCOPES,
  SHARED_SCOPES,
  TEAM_FORM_SCOPES,
  WRITE_SCOPES,
} from "@cpsdesk/contracts";
import { pageToolsFixture } from "../../support/mcp/fixture";
import { staffConnection } from "../../support/mcp/staff-reads";

const fixture = pageToolsFixture();
const PAGE_LIMIT = 64 * 1024;
const listing = z.object({
  result: z.object({
    tools: z.array(z.object({ name: z.string(), description: z.string().min(1) })),
    nextCursor: z.string().optional(),
  }),
});

it("lists every tool a Director can approve, each once, in pages an app can read", async () => {
  const send = await staffConnection(fixture, [
    ...READ_SCOPES,
    ...WRITE_SCOPES,
    ...SHARED_SCOPES,
    ...ADMIN_SCOPES,
    ...IMAGE_SCOPES,
    ...TEAM_FORM_SCOPES,
    ...FORM_DELETION_SCOPES,
    ...PAGE_SCOPES,
  ]);
  const names: string[] = [];
  const sizes: number[] = [];
  let cursor: string | undefined;
  do {
    const body = await (await send({ method: "tools/list", params: { cursor } })).text();
    sizes.push(Buffer.byteLength(body));
    const { result } = listing.parse(JSON.parse(body));
    names.push(...result.tools.map((tool) => tool.name));
    cursor = result.nextCursor;
  } while (cursor && sizes.length < 10);
  expect(cursor).toBeUndefined();
  expect(Math.max(...sizes)).toBeLessThanOrEqual(PAGE_LIMIT);
  expect(new Set(names).size).toBe(names.length);
  expect(names).toHaveLength(176);
});
