import { Injectable } from "@nestjs/common";
import { weekInput, weekOutput } from "@cpsdesk/contracts";
import { readTool } from "../../mcp/registry/read-tool";
import { ProjectBriefService } from "./project-brief.service";

@Injectable()
export class WeeklyReads {
  constructor(private readonly briefs: ProjectBriefService) {}
  tools() {
    return [
      readTool(
        "get_weekly_summary",
        "Count visible live phases completed over seven agency days from the given date, optionally for one client.",
        weekInput,
        weekOutput,
        (p, q, holds) =>
          this.briefs.weekly(
            p.agencyId,
            { kind: "staff", id: p.userId, holds },
            p.timeZone,
            q.from,
            q.clientId,
          ),
      ),
    ];
  }
}
