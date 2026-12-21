import { Injectable } from "@nestjs/common";
import {
  clientOverviewInput,
  clientOverviewOutput,
  searchClientsInput,
  searchClientsOutput,
  teamInput,
  clientTeamOutput,
} from "@cpsdesk/contracts";
import { readTool } from "../../mcp/registry/read-tool";
import {
  StaffAccessService,
  type ReadContext,
} from "../../connected-apps/access/staff-access.service";
import { CompanyDirectoryService } from "./company-directory.service";

@Injectable()
export class ClientReads {
  constructor(
    private readonly access: StaffAccessService,
    private readonly directory: CompanyDirectoryService,
  ) {}

  tools() {
    return [
      readTool(
        "search_clients",
        "Find visible companies by name. Search does not match contacts.",
        searchClientsInput,
        searchClientsOutput,
        (p, q) => this.search(p, q),
      ),
      readTool(
        "get_client_overview",
        "Look up a visible company name by client ID.",
        clientOverviewInput,
        clientOverviewOutput,
        (p, q) => this.overview(p, q),
      ),
      readTool(
        "get_client_team",
        "List the staff assigned to a client by client ID.",
        teamInput,
        clientTeamOutput,
        async (p, q) =>
          this.directory.team(
            p.agencyId,
            await this.access.viewer(p, "clients:read"),
            q.id,
            q.page,
          ),
      ),
    ];
  }

  async search(connection: ReadContext, input: unknown) {
    const viewer = await this.access.viewer(connection, "clients:read");
    const query = searchClientsInput.parse(input);
    return searchClientsOutput.parse(await this.directory.page(connection.agencyId, viewer, query));
  }

  async overview(connection: ReadContext, input: unknown) {
    const viewer = await this.access.viewer(connection, "clients:read");
    const { id } = clientOverviewInput.parse(input);
    const { name } = await this.directory.overview(connection.agencyId, viewer, id);
    return clientOverviewOutput.parse({ name });
  }
}
