import { Injectable } from "@nestjs/common";
import { teamWorkInput, teamWorkOutput } from "@cpsdesk/contracts";
import { pageOfItems } from "../../../core/http/paging";
import { StaffAccessService } from "../../connected-apps/access/staff-access.service";
import { readTool } from "../../mcp/registry/read-tool";
import { TeamWorkService } from "./team-work.service";

@Injectable()
export class TeamWorkReads {
  constructor(
    private readonly access: StaffAccessService,
    private readonly work: TeamWorkService,
  ) {}

  tools() {
    return [
      readTool(
        "list_team_work",
        "List the team's phases, posts, new leads and reports, open work first, optionally for one staff ID.",
        teamWorkInput,
        teamWorkOutput,
        async (p, { page, personId }) => {
          const viewer = await this.access.person(p, "team_work:read");
          const agency = { id: p.agencyId, timeZone: p.timeZone };
          const { items, counts } = await this.work.team(agency, viewer, { person: personId });
          return { ...pageOfItems(items, page), counts };
        },
      ),
    ];
  }
}
