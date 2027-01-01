import { Injectable } from "@nestjs/common";
import { filledTexts, replacedTexts } from "../../../assignments/own-texts";
import { change, requireChange } from "../../../mcp/changes/change";
import { cleanDescription } from "../phase-checks";
import { PhasesService } from "../phases.service";
import { OwnAssignmentService } from "./own-assignment.service";

@Injectable()
export class PhaseInputChanges {
  constructor(
    private readonly phases: PhasesService,
    private readonly own: OwnAssignmentService,
  ) {}

  tools() {
    return [
      change(
        "fill_my_phase_inputs",
        "Write the description or the link you were asked to fill in on a project phase. get_my_phase_inputs says which are yours and what is there now. Files are added in the portal.",
        async ({ agency, user, actor }, { projectId, id, description, link }) => {
          const phase = await this.phases.get(agency.id, user, projectId, id);
          requireChange(phase.view === "staff");
          const part = phase.teammates.find((teammate) => teammate.id === user.id);
          requireChange(part);
          const wanted = { description: description && cleanDescription(description), link };
          const texts = filledTexts({ given: part.inputs, lock: phase.inputLock }, phase, wanted);
          requireChange(texts);
          return {
            state: texts,
            names: { [id]: phase.title },
            about: { replaces: replacedTexts(texts) },
            apply: async () => {
              await this.own.fill(agency.id, user, projectId, id, texts, actor);
              return id;
            },
          };
        },
        (holds) => holds.has("pages.projects"),
      ),
    ];
  }
}
