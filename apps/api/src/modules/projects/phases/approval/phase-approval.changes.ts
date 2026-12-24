import { Injectable } from "@nestjs/common";
import type { Permission } from "@cpsdesk/permissions";
import { ClientsService } from "../../../clients/clients.service";
import { change, requireChange, type ChangeContext } from "../../../mcp/changes/change";
import { PhaseApprovalService } from "./phase-approval.service";

const mayAsk = (holds: ReadonlySet<Permission>) => holds.has("tasks.ask_approval");

/** Sending a phase to the client for approval, and taking that back, through a connected app. */
@Injectable()
export class PhaseApprovalChanges {
  constructor(
    private readonly clients: ClientsService,
    private readonly approvals: PhaseApprovalService,
  ) {}

  tools() {
    return [
      change(
        "ask_phase_approval",
        "Ask the client to approve this phase and notify them. They can open it even as a draft. memberId picks who answers; null asks the account owner.",
        async (context, { projectId, id, ...input }) => {
          const { agency, user, actor } = context;
          const { clientId, approval, state, names } = await this.phase(context, projectId, id);
          requireChange(approval !== "pending");
          const asked = await this.clients.askedPerson(agency.id, clientId, input.memberId);
          return {
            state: [state, asked],
            names: asked ? { ...names, [asked.id]: asked.name } : names,
            about: { asked: asked?.name ?? null },
            apply: async () => {
              await this.approvals.ask(agency.id, user, projectId, id, input, actor);
              return id;
            },
          };
        },
        mayAsk,
      ),
      change(
        "withdraw_phase_approval",
        "Take back an approval request the client hasn't answered yet.",
        async (context, { projectId, id }) => {
          const { agency, user, actor } = context;
          const { approval, state, names } = await this.phase(context, projectId, id);
          requireChange(approval === "pending");
          return {
            state,
            names,
            apply: async () => {
              await this.approvals.withdraw(agency.id, user, projectId, id, actor);
              return id;
            },
          };
        },
        mayAsk,
      ),
    ];
  }

  private async phase({ agency, user }: ChangeContext, projectId: string, id: string) {
    const { project, record } = await this.approvals.askable(agency.id, user, projectId, id);
    const { phase, rounds } = record;
    return {
      clientId: project.project.clientAccountId,
      approval: phase.approval,
      state: [phase.version, phase.approval, rounds[0]?.round.id],
      names: { [projectId]: project.project.title, [id]: phase.title },
    };
  }
}
