import { OAuthRedis } from "../../../../src/modules/oauth/provider/oauth-redis";
import type { AddressInfo } from "node:net";
import { createApp } from "../../../../src/app";
import { McpService } from "../../../../src/modules/mcp/mcp.service";
import type { TestApp } from "../test-app";
import { proxy } from "./proxy";

function observeCalls(service: McpService, observe: (signal: AbortSignal) => Promise<void>) {
  const register = service.registerTools.bind(service);
  service.registerTools = (server, principal) => {
    register(server, principal);
    server.server.use("tools/call", async (request, ctx, next) => {
      await observe(ctx.mcpReq.signal);
      return next(request, ctx);
    });
  };
}

export async function replica(portal: TestApp, onCall?: (signal: AbortSignal) => Promise<void>) {
  const app = await createApp(
    { ...portal.config, TRUST_PROXY: true },
    { mailer: portal.mail, objectStore: portal.store, pushSender: portal.push },
  );
  if (onCall) observeCalls(app.get(McpService), onCall);
  try {
    await app.listen(0, "127.0.0.1");
    const { port } = app.getHttpServer().address() as AddressInfo;
    const gateway = await proxy(port);
    return {
      ...gateway,
      disconnectOAuth: () => app.get(OAuthRedis).client.disconnect(),
      close: async () => {
        await gateway.close();
        await app.close();
      },
    };
  } catch (error) {
    await app.close();
    throw error;
  }
}
