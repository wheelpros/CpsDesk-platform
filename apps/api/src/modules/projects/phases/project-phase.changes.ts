import { Injectable } from "@nestjs/common";
import { change } from "../../mcp/changes/change";
import { PhasesService } from "./phases.service";
import { phaseValuesOf } from "./phase-checks";

@Injectable()
export class ProjectPhaseChanges {
  constructor(private readonly phases: PhasesService) {}
  tools() {
    return [
      change(
        "delete_phase",
        "Permanently delete this project phase, its files and assignments.",
        async ({ agency, user, actor }, { projectId, id }) => {
          const { project, record } = await this.phases.editable(agency.id, user, projectId, id);
          const { phase, files, teammates } = record;
          return {
            state: [project.project, phase, files, teammates],
            names: { [projectId]: project.project.title, [id]: phase.title },
            about: {
              files: files.map(({ id, name, purpose }) => ({ id, name, purpose })),
              assignments: teammates.map(({ id, name, status }) => ({ id, name, status })),
            },
            apply: async () => {
              await this.phases.delete(agency.id, user, projectId, id, actor);
              return id;
            },
          };
        },
      ),
      change(
        "create_phase",
        "Create a project phase. A date schedules it and publishNow releases it immediately.",
        async ({ agency, user, actor, key }, { projectId, ...fields }) => {
          const input = { ...fields, idempotencyKey: key };
          phaseValuesOf(input);
          const state = await this.phases.prepareCreate(agency.id, user, projectId, input);
          return {
            state,
            apply: async () =>
              (await this.phases.create(agency.id, user, projectId, input, actor)).id,
          };
        },
      ),
      change(
        "update_phase",
        "Replace the phase and assignments. A date schedules it and publishNow releases it immediately.",
        async ({ agency, user, actor }, { projectId, id, ...fields }) => {
          const state = await this.phases.prepareUpdate(agency.id, user, projectId, id, fields);
          const input = { ...fields, version: state.record.phase.version };
          phaseValuesOf(input);
          const { phase } = state.record;
          return {
            state,
            names: { [phase.id]: phase.title },
            apply: async () => {
              await this.phases.update(agency.id, user, projectId, id, input, actor);
              return id;
            },
          };
        },
      ),
    ];
  }
}
