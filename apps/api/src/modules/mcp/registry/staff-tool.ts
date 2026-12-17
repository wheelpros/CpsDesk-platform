import type { McpServer } from "@modelcontextprotocol/server";
import type { AccessScope } from "@cpsdesk/contracts";
import type { StaffPrincipal } from "../access/principal";

/** A tool as its module declares it. The registry decides who is offered it. */
export interface StaffTool {
  name: string;
  /** The area a person must have approved. Null for identity, which every connection has. */
  access: AccessScope | null;
  /** Additional approval for the optional draft image field. */
  imageAccess?: "content_images:write";
  available?: (principal: StaffPrincipal) => boolean;
  register(server: McpServer, principal: StaffPrincipal, attachments?: boolean): void;
}
