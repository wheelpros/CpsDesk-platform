import { Injectable } from "@nestjs/common";
import { change, requireChange } from "../../../mcp/changes/change";
import { PhasesService } from "../phases.service";
import { OwnAssignmentService } from "./own-assignment.service";

@Injectable()
export class PhaseNoteChanges {
  constructor(
    private readonly phases: PhasesService,
    private readonly own: OwnAssignmentService,
  ) {}

  tools() {
    return [
      change(
        "set_my_phase_note",
        "Replace your work note on a project phase you are assigned to. Your team can read it. Null clears it.",
        async ({ agency, user, actor }, { projectId, id, workNote }) => {
          const phase = await this.phases.get(agency.id, user, projectId, id);
          requireChange(phase.view === "staff");
          const part = phase.teammates.find((teammate) => teammate.id === user.id);
          requireChange(part && part.workNote !== workNote);
          return {
            state: part.workNote,
            names: { [id]: phase.title },
            about: { currentNote: part.workNote },
            apply: async () => {
              await this.own.set(agency.id, user, projectId, id, { workNote }, actor);
              return id;
            },
          };
        },
        (holds) => holds.has("pages.projects"),
      ),
    ];
  }
}
