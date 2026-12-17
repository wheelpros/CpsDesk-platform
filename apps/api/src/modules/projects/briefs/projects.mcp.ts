import { Injectable } from "@nestjs/common";
import {
  getProjectInput,
  getProjectOutput,
  listProjectsInput,
  listProjectsOutput,
  teamInput,
  phaseTeamOutput,
} from "@cpsdesk/contracts";
import { readTool } from "../../mcp/registry/read-tool";
import {
  StaffAccessService,
  type ReadContext,
} from "../../connected-apps/access/staff-access.service";
import { ProjectBriefService } from "./project-brief.service";

@Injectable()
export class ProjectReads {
  constructor(
    private readonly access: StaffAccessService,
    private readonly briefs: ProjectBriefService,
  ) {}

  tools() {
    return [
      readTool(
        "list_projects",
        "List visible projects, optionally filtered by client ID.",
        listProjectsInput,
        listProjectsOutput,
        (p, q) => this.list(p, q),
      ),
      readTool(
        "get_project",
        "Get a project and a page of live phases by project ID.",
        getProjectInput,
        getProjectOutput,
        (p, q) => this.get(p, q),
      ),
      readTool(
        "list_phase_teammates",
        "List people and assignment statuses for a live phase. Use a milestone ID from get_project.",
        teamInput,
        phaseTeamOutput,
        async (p, q) =>
          this.briefs.team(p.agencyId, await this.access.viewer(p, "projects:read"), q.id, q.page),
      ),
    ];
  }

  async list(connection: ReadContext, input: unknown) {
    const viewer = await this.access.viewer(connection, "projects:read");
    const query = listProjectsInput.parse(input);
    return listProjectsOutput.parse(await this.briefs.list(connection.agencyId, viewer, query));
  }

  async get(connection: ReadContext, input: unknown) {
    const viewer = await this.access.viewer(connection, "projects:read");
    const query = getProjectInput.parse(input);
    return getProjectOutput.parse(await this.briefs.get(connection.agencyId, viewer, query));
  }
}
