import { readFileSync } from "node:fs";
import { createServer } from "node:https";
import { request, type IncomingMessage, type ServerResponse } from "node:http";
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import { certificate, localFetch } from "./https";

function forward(port: number, req: IncomingMessage, res: ServerResponse) {
  const upstream = request(
    {
      hostname: "127.0.0.1",
      port,
      method: req.method,
      path: req.url,
      headers: {
        ...req.headers,
        "x-forwarded-proto": "https",
        "x-forwarded-host": req.headers.host,
      },
    },
    (response) => {
      res.writeHead(response.statusCode!, response.headers);
      response.pipe(res);
    },
  );
  upstream.on("error", () => res.destroy());
  res.once("close", () => upstream.destroy());
  req.pipe(upstream);
}

export async function proxy(apiPort: number) {
  const tls = certificate();
  // Playwright only intercepts the first URL in a redirect chain.
  const signIn = process.env.MCP_LOCAL_PORTAL === "1" && readFileSync("../web/dist/index.html");
  const server = createServer(tls, (req, res) => {
    if (req.headers.host === "chatgpt.com" || req.headers.host === "claude.ai")
      return res.end("Local OAuth callback");
    if (signIn && req.url?.startsWith("/sign-in?"))
      return res.writeHead(200, { "content-type": "text/html" }).end(signIn);
    if (!req.url?.startsWith("/api/") && !req.url?.startsWith("/.well-known/"))
      return res.writeHead(404).end();
    forward(apiPort, req, res);
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const port = (server.address() as AddressInfo).port;
  return {
    port,
    fetch: localFetch(port, tls.cert),
    close: async () => {
      server.close();
      server.closeAllConnections();
      await once(server, "close");
    },
  };
}
