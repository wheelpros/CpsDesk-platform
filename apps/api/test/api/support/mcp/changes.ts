import { expect } from "vitest";
import { z } from "zod";
import { changeReceipt, type ChangeName } from "@cpsdesk/contracts";
import type { staffConnection } from "./staff-reads";

export type Send = Awaited<ReturnType<typeof staffConnection>>;
export async function prepare(send: Send, name: ChangeName, args: object) {
  const response = await send({ name, args });
  const body = await response.json();
  expect(body, name).toHaveProperty("result.structuredContent.status", "pending");
  const pending = z
    .object({
      result: z.object({
        structuredContent: z.object({
          code: z.string().length(43),
          expiresAt: z.iso.datetime(),
          untrusted_content: z.object({ summary: z.string() }),
        }),
      }),
    })
    .parse(body).result.structuredContent;
  expect(Date.parse(pending.expiresAt) - Date.now()).toBeGreaterThan(840000);
  return { code: pending.code, summary: pending.untrusted_content.summary };
}
export async function confirm(send: Send, args: object) {
  return (await send({ name: "confirm_change", args })).json();
}
export async function apply(send: Send, name: ChangeName, args: object) {
  const proof = await prepare(send, name, args);
  const response = await confirm(send, proof);
  expect(response, name).toHaveProperty("result.structuredContent.tool", name);
  return z.object({ result: z.object({ structuredContent: changeReceipt }) }).parse(response).result
    .structuredContent.id!;
}
