import { Injectable } from "@nestjs/common";
import { needsEstimate } from "@cpsdesk/contracts";
import { change, requireChange, type ChangeContext } from "../../../mcp/changes/change";
import { PhasesService } from "../phases.service";
import { OwnAssignmentService } from "./own-assignment.service";

@Injectable()
export class PhaseChanges {
  constructor(
    private readonly phases: PhasesService,
    private readonly own: OwnAssignmentService,
  ) {}

  tools() {
    return [
      change(
        "set_my_phase_status",
        "Change your status on an assigned project phase. Add estimateMinutes when the phase asks for your estimate. Done needs every input you were given filled in first.",
        async (ctx, { projectId, id, ...work }) => {
          const { part, review } = await this.ownPart(ctx, projectId, id);
          if (needsEstimate(part, work.status)) requireChange(work.estimateMinutes);
          return {
            ...review,
            apply: async () => {
              await this.own.set(ctx.agency.id, ctx.user, projectId, id, work, ctx.actor);
              return id;
            },
          };
        },
      ),
      change(
        "set_my_phase_estimate",
        "Change your estimated minutes on an assigned project phase you have in progress.",
        async (ctx, { projectId, id, estimateMinutes }) => {
          const { part, review } = await this.ownPart(ctx, projectId, id);
          requireChange(part.status === "in_progress" && part.estimateMinutes !== estimateMinutes);
          return {
            ...review,
            apply: async () => {
              const { agency, user, actor } = ctx;
              await this.own.setEstimate(agency.id, user, projectId, id, estimateMinutes, actor);
              return id;
            },
          };
        },
      ),
    ];
  }

  private async ownPart({ agency, user }: ChangeContext, projectId: string, id: string) {
    const phase = await this.phases.get(agency.id, user, projectId, id);
    requireChange(phase.view === "staff");
    const part = phase.teammates.find((teammate) => teammate.id === user.id);
    requireChange(part);
    return {
      part,
      review: { state: [phase.version, phase.teammates], names: { [phase.id]: phase.title } },
    };
  }
}
