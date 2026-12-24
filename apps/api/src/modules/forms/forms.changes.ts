import { Injectable } from "@nestjs/common";
import { change, requireChange, type ChangeContext } from "../mcp/changes/change";
import { FormNotifier } from "./notify/form-notifier";
import { FormReviewService } from "./review/form-review.service";
import { FormsService } from "./build/forms.service";
import { connectedViewer } from "./forms-viewer";

@Injectable()
export class FormChanges {
  constructor(
    private readonly forms: FormsService,
    private readonly review: FormReviewService,
    private readonly notifier: FormNotifier,
  ) {}
  tools() {
    return [
      change(
        "review_form",
        "Approve and release a form to the client or return it to the author with a note.",
        async ({ agency, user, actor }, { id, decision, note }) => {
          const form = await this.forms.open(agency.id, user, id);
          requireChange(form.can.review);
          return {
            names: { [form.id]: form.title },
            about: { client: form.client.name, author: form.author.name },
            state: [
              form,
              await this.notifier.reviewAudience(agency.id, id, decision === "approve"),
            ],
            apply: async () => {
              if (decision === "approve")
                await this.review.approve(agency, user, id, form.version, actor);
              else {
                requireChange(note);
                await this.review.sendBack(
                  agency,
                  user,
                  id,
                  { version: form.version, note },
                  actor,
                );
              }
              return id;
            },
          };
        },
      ),
      change(
        "delete_form",
        "Permanently delete a client form. Its questions, answers and uploaded files are erased for good.",
        async ({ agency, user, actor, principal, holds }, { id }) => {
          const viewer = connectedViewer(principal, holds, "form_deletion:write");
          const form = await this.forms.visible(agency.id, viewer, id);
          requireChange(form.can.delete);
          return {
            state: form,
            names: { [form.id]: form.title },
            about: {
              client: form.client.name,
              author: form.author.name,
              // The whole company answers once.
              peopleWhoAnswered: form.status === "completed" ? 1 : 0,
            },
            apply: async () => {
              await this.forms.delete(agency.id, user, id, form.version, actor);
              return id;
            },
          };
        },
        (holds) => holds.has("pages.forms"),
      ),
      change(
        "create_form_draft",
        "Create an unreleased form in the internal review queue.",
        async (ctx, input) => {
          const state = await this.client(ctx, input.clientId);
          return {
            state,
            apply: () => this.forms.saveDraft(ctx.agency.id, ctx.user, input, ctx.actor),
          };
        },
      ),
      change(
        "update_form",
        "Replace an unreleased form and keep it in the internal review queue.",
        async (ctx, { id, ...input }) => {
          const { agency, user, actor } = ctx;
          const form = await this.forms.open(agency.id, user, id);
          requireChange(form.can.edit && !form.released);
          const client = await this.client(ctx, input.clientId);
          return {
            state: [form.version, client],
            names: { [form.id]: form.title },
            apply: () =>
              this.forms.saveDraft(agency.id, user, input, actor, { id, version: form.version }),
          };
        },
      ),
    ];
  }
  private async client({ agency, user }: ChangeContext, id: string) {
    const client = (await this.forms.clients(agency.id, user)).items.find((c) => c.id === id);
    requireChange(client);
    return client;
  }
}
