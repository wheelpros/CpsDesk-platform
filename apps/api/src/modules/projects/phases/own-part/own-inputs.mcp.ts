import { Injectable } from "@nestjs/common";
import {
  missingInputs,
  myPhaseInputsInput,
  myPhaseInputsOutput,
  phaseInputState,
  type StaffPhase,
} from "@cpsdesk/contracts";
import { notFound } from "../../../../core/http/not-found";
import { StaffAccessService } from "../../../connected-apps/access/staff-access.service";
import { readTool } from "../../../mcp/registry/read-tool";
import { PhasesService } from "../phases.service";

@Injectable()
export class PhaseInputReads {
  constructor(
    private readonly access: StaffAccessService,
    private readonly phases: PhasesService,
  ) {}

  tools() {
    return [
      readTool(
        "get_my_phase_inputs",
        "Read what you were asked to fill in on a project phase you work on: your inputs, the note that came with them, which are still missing and the description and link as they are. An input lock means they are closed for now.",
        myPhaseInputsInput,
        myPhaseInputsOutput,
        async (p, { projectId, id }) => {
          const user = await this.access.person(p, "assigned_inputs:write");
          const phase = await this.phases.get(p.agencyId, user, projectId, id);
          const part =
            phase.view === "staff" && phase.teammates.find((mate) => mate.id === user.id);
          if (phase.view !== "staff" || !part) throw notFound();
          const { title, description, link, inputLock } = phase;
          return {
            ...{ id, title, description, link, inputLock },
            assignmentNote: part.assignmentNote,
            given: part.inputs,
            missing: missingInputs(part.inputs, stateOf(phase)),
          };
        },
        (holds) => holds.has("pages.projects"),
      ),
    ];
  }
}

const stateOf = (phase: StaffPhase) => {
  const { clientImages, clientFiles, gallery, teamFiles } = phase;
  const files = { client_images: clientImages, client: clientFiles, gallery, team: teamFiles };
  const kinds = Object.keys(files) as (keyof typeof files)[];
  return phaseInputState({
    hasDescription: Boolean(phase.description),
    hasLink: Boolean(phase.link),
    hasCover: Boolean(phase.cover),
    fileKinds: kinds.filter((kind) => files[kind].length),
  });
};
