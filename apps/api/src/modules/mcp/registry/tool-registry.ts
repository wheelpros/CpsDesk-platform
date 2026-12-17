import { Injectable } from "@nestjs/common";
import type { AccessScope } from "@cpsdesk/contracts";
import { AccessCatalog } from "../../oauth/access-catalog";
import { whoamiTool } from "../../profile/whoami.mcp";
import type { StaffPrincipal } from "../access/principal";
import type { StaffTool } from "./staff-tool";

/** Stops the app from starting with a tool nobody can approve, or an area that opens nothing. */
export function checkTools(tools: readonly StaffTool[], released: readonly AccessScope[]) {
  if (new Set(tools.map((tool) => tool.name)).size !== tools.length)
    throw new Error("Duplicate tool name");
  const used = new Set(tools.flatMap((tool) => tool.access ?? []));
  if (released.length !== used.size || !released.every((access) => used.has(access)))
    throw new Error("Released access and registered tools differ");
  return tools;
}

@Injectable()
export class ToolRegistry {
  private readonly tools: readonly StaffTool[];

  constructor(catalog: AccessCatalog) {
    this.tools = checkTools([whoamiTool], catalog.released);
  }

  for(principal: StaffPrincipal) {
    return this.tools.filter(({ access }) => access === null || principal.access.has(access));
  }

  /** A name that is safe to record. Callers can send anything as a tool name. */
  recordedName(name: unknown) {
    return this.tools.find((tool) => tool.name === name)?.name ?? "unknown";
  }
}
