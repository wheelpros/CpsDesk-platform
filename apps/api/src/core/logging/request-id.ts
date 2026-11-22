import { randomUUID } from "node:crypto";
import type { IncomingMessage } from "node:http";

const REQUEST_ID = /^[\w-]{8,64}$/;

/**
 * One id per request, shared by Fastify, the logs and the audit trail. A
 * well-formed X-Request-Id from the proxy is kept; anything else is replaced.
 * The chosen id is written back to the header so the logger reads the same one.
 */
export function assignRequestId(request: IncomingMessage): string {
  const incoming = request.headers["x-request-id"];
  const id = typeof incoming === "string" && REQUEST_ID.test(incoming) ? incoming : randomUUID();
  request.headers["x-request-id"] = id;
  return id;
}
