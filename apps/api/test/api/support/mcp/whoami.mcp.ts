import { createMcpHandler, McpServer } from "@modelcontextprotocol/server";
import { whoamiInput, whoamiOutput } from "@cpsdesk/contracts";

export function identityHandler(
  agency: string,
  displayName: string,
  onCall?: (signal: AbortSignal) => Promise<void>,
) {
  return createMcpHandler(
    () => {
      const server = new McpServer({ name: "cpsdesk-test", version: "1.0.0" });
      server.registerTool(
        "whoami",
        {
          description: "Return the signed-in staff member and approved capabilities.",
          inputSchema: whoamiInput,
          outputSchema: whoamiOutput,
          annotations: { readOnlyHint: true, openWorldHint: false },
        },
        async (_, ctx) => {
          await onCall?.(ctx.mcpReq.signal);
          ctx.mcpReq.signal.throwIfAborted();
          const structuredContent = whoamiOutput.parse({
            agency,
            displayName,
            capabilities: ["whoami"],
          });
          return {
            structuredContent,
            content: [{ type: "text" as const, text: JSON.stringify(structuredContent) }],
          };
        },
      );
      return server;
    },
    { responseMode: "json", legacy: "stateless" },
  );
}
