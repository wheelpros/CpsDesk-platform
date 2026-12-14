import { expect, it } from "vitest";
import { responseBody } from "../../src/modules/mcp/transport/response-body";

it("limits the encoded response across chunks without splitting multibyte characters", async () => {
  const text = "é".repeat(32768);
  expect(await responseBody(new Response(text))).toBe(text);
  const body = new ReadableStream({
    start(controller) {
      controller.enqueue(new TextEncoder().encode(text));
      controller.enqueue(new Uint8Array([1]));
      controller.close();
    },
  });
  await expect(responseBody(new Response(body))).rejects.toThrow("Response limit");
});
