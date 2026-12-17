import { ProtocolError, type McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import { hashToken } from "../../../core/auth/tokens";

const list = z.object({ tools: z.array(z.looseObject({ name: z.string() })) });
const params = z.object({ cursor: z.string().optional() }).optional();
// Leave room for the JSON-RPC envelope and the legacy SSE wrapper.
const limit = 60 * 1024;

/** Only paginate large listings. Recompute visibility for every page, just like a tool call. */
export function pageDiscovery(server: McpServer) {
  server.server.use("tools/list", async (request, context, next) => {
    const result = await next(request, context);
    const { tools } = list.parse(result);
    const cursor = params.parse(request.params)?.cursor;
    const offset = cursor === undefined ? 0 : tools.findIndex((t) => hashToken(t.name) === cursor);
    if (offset < 0) throw new ProtocolError(-32602, "Invalid tool cursor");
    let size = 0;
    const page = [];
    for (const tool of tools.slice(offset)) {
      size += Buffer.byteLength(JSON.stringify(tool)) + 1;
      if (size > limit) {
        if (!page.length) throw new ProtocolError(-32603, "Unable to list tools");
        return { ...result, tools: page, nextCursor: hashToken(tool.name) };
      }
      page.push(tool);
    }
    return { ...result, tools: page };
  });
}
