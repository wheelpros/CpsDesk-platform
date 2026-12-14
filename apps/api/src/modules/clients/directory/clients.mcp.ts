import {
  clientOverviewInput,
  clientOverviewOutput,
  searchClientsInput,
  searchClientsOutput,
} from "@cpsdesk/contracts";
import type {
  StaffAccessService,
  StaffConnection,
} from "../../connected-apps/access/staff-access.service";
import type { CompanyDirectoryService } from "./company-directory.service";

export class ClientReads {
  constructor(
    private readonly access: StaffAccessService,
    private readonly directory: CompanyDirectoryService,
  ) {}

  async search(connection: StaffConnection, input: unknown) {
    const viewer = await this.access.viewer(connection, "search_clients");
    const query = searchClientsInput.parse(input);
    return searchClientsOutput.parse(await this.directory.page(connection.agencyId, viewer, query));
  }

  async overview(connection: StaffConnection, input: unknown) {
    const viewer = await this.access.viewer(connection, "get_client_overview");
    const { id } = clientOverviewInput.parse(input);
    return clientOverviewOutput.parse(
      await this.directory.overview(connection.agencyId, viewer, id),
    );
  }
}
