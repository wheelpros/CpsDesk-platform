import { Injectable } from "@nestjs/common";
import type { Permission } from "@cpsdesk/permissions";
import { change, type ChangeContext } from "../../mcp/changes/change";
import { SignUpQueueService } from "./sign-up-queue.service";

const decides = (holds: ReadonlySet<Permission>) => holds.has("clients.approve");

@Injectable()
export class SignUpChanges {
  constructor(private readonly queue: SignUpQueueService) {}

  tools() {
    return [
      change(
        "approve_sign_up_request",
        "Turn a sign-up request into a client and email its owner a link to choose a password.",
        async (ctx, { id }) => ({
          ...(await this.waiting(ctx, id)),
          apply: async () =>
            (await this.queue.approve(ctx.agency, ctx.user, id, ctx.actor)).clientId,
        }),
        decides,
      ),
      change(
        "reject_sign_up_request",
        "Turn down a sign-up request. It leaves the list and nobody is emailed.",
        async (ctx, { id }) => ({
          ...(await this.waiting(ctx, id)),
          apply: async () => {
            await this.queue.reject(ctx.agency.id, id, ctx.actor);
            return id;
          },
        }),
        decides,
      ),
    ];
  }

  private async waiting({ agency, user }: ChangeContext, id: string) {
    const request = await this.queue.detail(agency.id, user, id);
    const { name, email, company, companyTaken } = request;
    return {
      state: request,
      names: { [request.id]: company },
      about: { name, email, company, anotherClientHasThisName: companyTaken },
    };
  }
}
