import { pageDiscovery } from "./registry/discovery";
import { Injectable } from "@nestjs/common";
import { createMcpHandler, McpServer } from "@modelcontextprotocol/server";
import type { StaffPrincipal } from "./access/principal";
import { registerPrompts } from "./registry/prompts";
import { ToolRegistry } from "./registry/tool-registry";

@Injectable()
export class McpService {
  constructor(private readonly registry: ToolRegistry) {}

  handler(principal: StaffPrincipal) {
    return createMcpHandler(
      () => {
        const server = new McpServer({ name: "cpsdesk", version: "1.0.0" });
        this.registerTools(server, principal);
        return server;
      },
      { responseMode: "json", legacy: "stateless" },
    );
  }
  registerTools(server: McpServer, principal: StaffPrincipal) {
    const tools = this.registry.for(principal);
    for (const tool of tools) tool.register(server, principal, this.registry.staffEnabled);
    pageDiscovery(server);
    if (this.registry.staffEnabled || principal.clientAccountId) registerPrompts(server, tools);
  }
}
