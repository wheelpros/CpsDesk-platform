import { Injectable } from "@nestjs/common";
import { TeamWorkReads } from "../../dashboard/team-work/team-work.mcp";

/** The reading tools behind MCP_PAGE_TOOLS, page by page. */
@Injectable()
export class PageReads {
  constructor(private readonly teamWork: TeamWorkReads) {}

  tools() {
    return [this.teamWork].flatMap((page) => page.tools());
  }
}
