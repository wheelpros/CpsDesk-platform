import { clientId, resource } from "./oauth/issuer";
import type { localFetch } from "./https";

type Send = ReturnType<typeof localFetch>;
export function exchange(send: Send, fields: Record<string, string>) {
  return send("/api/oauth/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: clientId, resource, ...fields }),
  });
}

export function invoke(
  send: Send,
  token: string,
  options: {
    host?: string;
    publicInquiries?: boolean;
    headers?: Record<string, string>;
    method?: string;
    params?: object;
    version?: string;
    name?: string;
    args?: object;
    signal?: AbortSignal;
  } = {},
) {
  const method = options.method ?? "tools/call";
  const version = options.version ?? "2026-07-28";
  const call = method === "tools/call";
  const path = options.publicInquiries ? "/api/mcp/public" : "/api/mcp";
  return send(new URL(path, "https://" + (options.host ?? "demo") + ".cpsdesk.test"), {
    method: "POST",
    signal: options.signal,
    headers: {
      accept: "application/json, text/event-stream",
      "content-type": "application/json",
      "mcp-method": method,
      "mcp-protocol-version": version,
      ...((call || method === "prompts/get") && { "mcp-name": options.name ?? "whoami" }),
      ...(method === "resources/read" && { "mcp-name": options.name ?? "" }),
      ...(token && { authorization: "Bearer " + token }),
      ...options.headers,
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method,
      params: {
        ...options.params,
        ...(call && { name: options.name ?? "whoami", arguments: options.args ?? {} }),
        _meta: {
          "io.modelcontextprotocol/protocolVersion": version,
          "io.modelcontextprotocol/clientInfo": { name: "probe", version: "1" },
          "io.modelcontextprotocol/clientCapabilities": {},
        },
      },
    }),
  });
}
