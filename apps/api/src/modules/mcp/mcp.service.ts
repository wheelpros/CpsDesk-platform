import { Injectable } from "@nestjs/common";
import { createMcpHandler, McpServer } from "@modelcontextprotocol/server";
import type { StaffPrincipal } from "./access/principal";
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
    for (const tool of this.registry.for(principal)) tool.register(server, principal);
  }
}
