import { Injectable } from "@nestjs/common";
import { SignUpReads } from "../../clients/sign-ups/sign-ups.mcp";
import { TeamWorkReads } from "../../dashboard/team-work/team-work.mcp";

/** The reading tools behind MCP_PAGE_TOOLS, page by page. */
@Injectable()
export class PageReads {
  constructor(
    private readonly teamWork: TeamWorkReads,
    private readonly signUps: SignUpReads,
  ) {}

  tools() {
    return [this.teamWork, this.signUps].flatMap((page) => page.tools());
  }
}
