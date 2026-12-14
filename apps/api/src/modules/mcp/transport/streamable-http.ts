import { responseBody } from "./response-body";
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

export async function dispatchMcp(
  req: FastifyRequest,
  reply: FastifyReply,
  endpoint: { resource: string; handler: ReturnType<McpService["handler"]> },
) {
  const controller = new AbortController();
  const abort = () => controller.abort();
  const timer = setTimeout(() => controller.abort(new Error("timeout")), 10000);
  const interrupted = new Promise<never>((_, reject) =>
    controller.signal.addEventListener("abort", () => reject(controller.signal.reason), {
      once: true,
    }),
  );
  reply.raw.once("close", abort);
  try {
    const request = toRequest(req, endpoint.resource, controller.signal);
    const response = await Promise.race([endpoint.handler.fetch(request), interrupted]);
    const body = await Promise.race([responseBody(response), interrupted]);
    return {
      status: response.status,
      type: response.headers.get("content-type") ?? "text/plain",
      body,
      outcome: undefined,
    };
  } catch (error) {
    if (!controller.signal.aborted) throw error;
    return {
      status: 504,
      type: "application/json",
      body: "{}",
      outcome: reply.raw.destroyed ? ("cancelled" as const) : ("timeout" as const),
    };
  } finally {
    clearTimeout(timer);
    reply.raw.off("close", abort);
    await endpoint.handler.close();
  }
}
