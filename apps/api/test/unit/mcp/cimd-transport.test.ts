import { IncomingMessage } from "node:http";
import { Socket } from "node:net";
import type { LookupAddress } from "node:dns";
import { get } from "node:https";
import { expect, it, vi } from "vitest";
import { readDocument, DocumentTransport } from "../../../src/modules/oauth/cimd/transport";

const lookup = vi.hoisted(() => vi.fn<() => Promise<LookupAddress[]>>());
vi.mock("node:dns/promises", () => ({ lookup }));
vi.mock("node:https", () => ({ get: vi.fn() }));
const source = "https://chatgpt.com/oauth/client.json";

function response(body: string, status = 200, type = "application/json") {
  const message = new IncomingMessage(new Socket());
  message.statusCode = status;
  message.headers = { "content-type": type, "cache-control": "public, max-age=300" };
  message.push(Buffer.from(body));
  message.push(null);
  return message;
}

it("limits response type, redirects, size and malformed JSON", async () => {
  await expect(readDocument(response("{}"))).resolves.toEqual({ body: {}, ttl: 300 });
  for (const message of [
    response("{}", 302),
    response("{}", 200, "text/html"),
    response("{"),
    response(" ".repeat(32768) + "{}"),
  ]) {
    await expect(readDocument(message)).rejects.toThrow();
  }
});

it("blocks unapproved origins before DNS and mixed answers before TLS", async () => {
  const transport = new DocumentTransport();
  const signal = AbortSignal.timeout(1000);
  await expect(transport.retrieve(source + "?x", signal)).rejects.toThrow();
  expect(lookup).not.toHaveBeenCalled();
  lookup.mockResolvedValueOnce([
    { address: "1.1.1.1", family: 4 },
    { address: "::1", family: 6 },
  ]);
  await expect(transport.retrieve(source, signal)).rejects.toThrow("Unsafe destination");
  expect(get).not.toHaveBeenCalled();
});

it("bounds a stalled DNS lookup", async () => {
  lookup.mockImplementationOnce(() => new Promise(() => {}));
  await expect(new DocumentTransport().retrieve(source, AbortSignal.timeout(20))).rejects.toThrow(
    "timeout",
  );
  expect(get).not.toHaveBeenCalled();
});

it("pins the checked IP and preserves the verified TLS hostname", async () => {
  lookup.mockResolvedValueOnce([{ address: "1.1.1.1", family: 4 }]);
  vi.mocked(get).mockImplementationOnce(() => {
    throw new Error("fixture");
  });
  await expect(new DocumentTransport().retrieve(source, AbortSignal.timeout(1000))).rejects.toThrow(
    "fixture",
  );
  expect(get).toHaveBeenCalledWith(
    expect.objectContaining({
      hostname: "1.1.1.1",
      servername: "chatgpt.com",
      agent: false,
      rejectUnauthorized: true,
      headers: { host: "chatgpt.com", accept: "application/json" },
    }),
  );
});
