import { Injectable } from "@nestjs/common";
import {
  clientPhaseInput,
  clientPhaseOutput,
  clientPhasesInput,
  clientPhasesOutput,
} from "@cpsdesk/contracts";
import { pageFrom } from "../../../core/http/paging";
import { ClientPersonService } from "../../mcp/client/client-person";
import { readTool } from "../../mcp/registry/read-tool";
import { PhasesService } from "./phases.service";

@Injectable()
export class ClientPhaseReads {
  constructor(
    private readonly people: ClientPersonService,
    private readonly phases: PhasesService,
  ) {}

  tools() {
    return [
      readTool(
        "list_my_project_phases",
        "List the phases of one of your company's projects, and which ones wait for approval.",
        clientPhasesInput,
        clientPhasesOutput,
        async (p, { projectId, page }) => {
          const user = await this.people.of(p);
          const { items, total } = await this.phases.page(p.agencyId, user, projectId, { page });
          return pageFrom<unknown>(items, total, page);
        },
      ),
      readTool(
        "get_my_phase",
        "Read a phase of your company's project, with what was asked about it.",
        clientPhaseInput,
        clientPhaseOutput,
        async (p, { projectId, id }) =>
          this.phases.get(p.agencyId, await this.people.of(p), projectId, id),
      ),
    ];
  }
}
