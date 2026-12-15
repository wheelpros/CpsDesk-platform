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

it("cancels a stalled response reader and releases its lock on abort", async () => {
  const controller = new AbortController();
  let stopped = false;
  const stream = new ReadableStream<Uint8Array>({
    cancel() {
      stopped = true;
    },
  });
  const result = responseBody(new Response(stream), controller.signal);
  controller.abort();
  await expect(result).rejects.toThrow();
  expect(stopped).toBe(true);
  expect(stream.locked).toBe(false);
}, 1500);
