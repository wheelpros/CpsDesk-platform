import type { FastifyRequest, FastifyReply } from "fastify";
import type { McpService } from "../mcp.service";

const protocolHeaders = [
  "accept",
  "content-type",
  "mcp-method",
  "mcp-name",
  "mcp-protocol-version",
];

function toRequest(req: FastifyRequest, resource: string, signal: AbortSignal) {
  const headers = new Headers();
  for (const key of protocolHeaders) {
    const value = req.headers[key];
    if (typeof value === "string") headers.set(key, value);
  }
  return new Request(resource, { method: "POST", headers, body: JSON.stringify(req.body), signal });
}

export async function serveMcp(
  req: FastifyRequest,
  reply: FastifyReply,
  endpoint: { resource: string; handler: ReturnType<McpService["handler"]> },
) {
  const controller = new AbortController();
  const abort = () => controller.abort();
  reply.raw.once("close", abort);
  try {
    const request = toRequest(req, endpoint.resource, controller.signal);
    const response = await endpoint.handler.fetch(request);
    const body = await response.text();
    return reply
      .code(response.status)
      .type(response.headers.get("content-type") ?? "text/plain")
      .send(body);
  } finally {
    reply.raw.off("close", abort);
    await endpoint.handler.close();
  }
}
