import { expect } from "vitest";
import { z } from "zod";
import type { Send } from "./changes";

const toolList = z.object({
  result: z.object({
    tools: z.array(
      z.object({ name: z.string(), annotations: z.object({ readOnlyHint: z.boolean() }) }),
    ),
    nextCursor: z.string().optional(),
  }),
});
const MAX_PAGES = 8;

/** Every tool a connection can discover, following the pages an app would. */
export async function discoveredTools(send: Send) {
  const tools: z.infer<typeof toolList>["result"]["tools"] = [];
  let cursor: string | undefined;
  for (let page = 0; page < MAX_PAGES; page++) {
    const res = await send({ method: "tools/list", params: { cursor } });
    expect(res.status).toBe(200);
    const { result } = toolList.parse(await res.json());
    tools.push(...result.tools);
    cursor = result.nextCursor;
    if (!cursor) return tools;
  }
  throw new Error("The tool list never ended");
}
