import type { McpServer } from "@modelcontextprotocol/server";
import { whoamiInput, whoamiOutput } from "@cpsdesk/contracts";
import type { StaffPrincipal } from "../mcp/access/principal";

export function registerWhoami(server: McpServer, principal: StaffPrincipal) {
  server.registerTool(
    "whoami",
    {
      description: "Return the signed-in staff member and approved capabilities.",
      inputSchema: whoamiInput,
      outputSchema: whoamiOutput,
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    (_, ctx) => {
      ctx.mcpReq.signal.throwIfAborted();
      const structuredContent = whoamiOutput.parse({
        agency: principal.agency,
        displayName: principal.displayName,
        capabilities: principal.capabilities,
      });
      return {
        structuredContent,
        content: [{ type: "text" as const, text: JSON.stringify(structuredContent) }],
      };
    },
  );
}
