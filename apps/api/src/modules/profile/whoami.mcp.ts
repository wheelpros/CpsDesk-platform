import { toolTitle } from "../mcp/registry/tool-title";
import type { McpServer } from "@modelcontextprotocol/server";
import { IDENTITY_SCOPE, whoamiInput, whoamiOutput } from "@cpsdesk/contracts";
import type { StaffPrincipal } from "../mcp/access/principal";
import type { StaffTool } from "../mcp/registry/staff-tool";

function register(server: McpServer, principal: StaffPrincipal) {
  server.registerTool(
    "whoami",
    {
      title: toolTitle("whoami"),
      description: "Return the signed-in person and approved capabilities.",
      inputSchema: whoamiInput,
      outputSchema: whoamiOutput,
      annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
    },
    (_, ctx) => {
      ctx.mcpReq.signal.throwIfAborted();
      const structuredContent = whoamiOutput.parse({
        agency: principal.agency,
        displayName: principal.displayName,
        capabilities: [IDENTITY_SCOPE, ...principal.access.keys()],
      });
      return {
        structuredContent,
        content: [{ type: "text" as const, text: JSON.stringify(structuredContent) }],
      };
    },
  );
}

export const whoamiTool: StaffTool = { name: "whoami", access: null, register };
