import { Injectable } from "@nestjs/common";
import { createMcpHandler, McpServer } from "@modelcontextprotocol/server";
import type { StaffPrincipal } from "./access/principal";
import { registerWhoami } from "../profile/whoami.mcp";

@Injectable()
export class McpService {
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
    if (principal.capabilities.includes("whoami")) registerWhoami(server, principal);
  }
}
