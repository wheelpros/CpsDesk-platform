import { Injectable } from "@nestjs/common";
import type { Permission } from "@cpsdesk/permissions";
import { ClientsService } from "../../clients/clients.service";
import { change, requireChange, type ChangeContext } from "../../mcp/changes/change";
import { ApprovalService } from "./approval.service";

const mayAsk = (holds: ReadonlySet<Permission>) => holds.has("content.ask_approval");

/** Sending a post to its client for approval, and taking that back, through a connected app. */
@Injectable()
export class PostApprovalChanges {
  constructor(
    private readonly clients: ClientsService,
    private readonly approvals: ApprovalService,
  ) {}

  tools() {
    return [
      change(
        "ask_post_approval",
        "Ask the client to approve this post and notify them. They can open it even as a draft. memberId picks who answers; null asks the account owner.",
        async (ctx, { id, ...input }) => {
          const { agency, user, actor } = ctx;
          const { clientAccountId, approval, state, names } = await this.post(ctx, id);
          requireChange(approval !== "pending");
          const asked = await this.clients.askedPerson(agency.id, clientAccountId, input.memberId);
          return {
            state: [state, asked],
            names: asked ? { ...names, [asked.id]: asked.name } : names,
            about: { asked: asked?.name ?? null },
            apply: async () => {
              await this.approvals.ask(agency.id, user, id, input, actor);
              return id;
            },
          };
        },
        mayAsk,
      ),
      change(
        "withdraw_post_approval",
        "Take back an approval request on a post that the client hasn't answered yet.",
        async (ctx, { id }) => {
          const { agency, user, actor } = ctx;
          const { approval, state, names } = await this.post(ctx, id);
          requireChange(approval === "pending");
          return {
            state,
            names,
            apply: async () => {
              await this.approvals.withdraw(agency.id, user, id, actor);
              return id;
            },
          };
        },
        mayAsk,
      ),
    ];
  }

  private async post({ agency, user }: ChangeContext, id: string) {
    const { clientAccountId, record } = await this.approvals.askable(agency.id, user, id);
    const { post, rounds } = record;
    return {
      clientAccountId,
      approval: post.approval,
      state: [post.version, post.approval, rounds[0]?.round.id],
      names: { [id]: post.title },
    };
  }
}
