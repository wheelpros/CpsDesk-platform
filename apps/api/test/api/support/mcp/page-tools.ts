import { expect } from "vitest";
import { z } from "zod";
import type { ChangeName, ReadName } from "@cpsdesk/contracts";
import { caller } from "../people";
import type { Send } from "./changes";
import type { McpFixture } from "./fixture";

const answer = z.object({
  result: z.object({ structuredContent: z.object({ untrusted_content: z.unknown() }) }),
});

/** What a reading tool returns, without its envelope. */
export async function read(send: Send, name: ReadName, args: object = {}) {
  const body = await (await send({ name, args })).json();
  expect(body, name).not.toHaveProperty("result.isError", true);
  return answer.parse(body).result.structuredContent.untrusted_content;
}

/** The whole refusal, so a test can compare one with another. */
export async function refused(send: Send, name: ReadName | ChangeName, args: object) {
  const body = await (await send({ name, args })).json();
  expect(body, name).toHaveProperty("result.isError", true);
  return JSON.stringify(z.object({ result: z.unknown() }).parse(body).result);
}

export const STALE = "The record or access changed. Prepare a new summary.";

/** Gives or takes back one permission for a person of the demo agency. */
export async function allow(
  fixture: McpFixture,
  personId: string,
  permission: string,
  allowed: boolean | null,
) {
  const { portal, cookie } = fixture();
  const url = "/api/settings/permissions/people/" + personId;
  const changes = [{ permission, allowed }];
  const reply = await caller(portal.app, "demo")(cookie, "PUT", url, { changes });
  expect(reply.statusCode, reply.body).toBeLessThan(300);
}
