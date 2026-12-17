import {
  getProjectInput,
  getProjectOutput,
  listProjectsInput,
  listProjectsOutput,
} from "@cpsdesk/contracts";
import type {
  StaffAccessService,
  StaffConnection,
} from "../../connected-apps/access/staff-access.service";
import type { ProjectBriefService } from "./project-brief.service";

export class ProjectReads {
  constructor(
    private readonly access: StaffAccessService,
    private readonly briefs: ProjectBriefService,
  ) {}

  async list(connection: StaffConnection, input: unknown) {
    const viewer = await this.access.viewer(connection, "projects:read");
    const query = listProjectsInput.parse(input);
    return listProjectsOutput.parse(await this.briefs.list(connection.agencyId, viewer, query));
  }

  async get(connection: StaffConnection, input: unknown) {
    const viewer = await this.access.viewer(connection, "projects:read");
    const query = getProjectInput.parse(input);
    return getProjectOutput.parse(await this.briefs.get(connection.agencyId, viewer, query));
  }
}
