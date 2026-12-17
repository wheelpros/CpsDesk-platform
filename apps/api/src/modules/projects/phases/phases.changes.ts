import { Injectable } from "@nestjs/common";
import { change, requireChange } from "../../mcp/changes/change";
import { PhasesService } from "./phases.service";

@Injectable()
export class PhaseChanges {
  constructor(private readonly phases: PhasesService) {}
  tools() {
    return [
      change(
        "set_my_phase_status",
        "Change your status on an assigned project phase.",
        async ({ agency, user, actor }, { projectId, id, status }) => {
          const phase = await this.phases.get(agency.id, user, projectId, id);
          requireChange(phase.view === "staff" && phase.can.setOwnStatus);
          return {
            state: [phase.version, phase.teammates],
            names: { [phase.id]: phase.title },
            apply: async () => {
              await this.phases.setOwn(agency.id, user, projectId, id, { status }, actor);
              return id;
            },
          };
        },
      ),
    ];
  }
}
