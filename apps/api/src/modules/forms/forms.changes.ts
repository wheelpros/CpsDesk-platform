import { Injectable } from "@nestjs/common";
import { change, requireChange, type ChangeContext } from "../mcp/changes/change";
import { FormsService } from "./build/forms.service";

@Injectable()
export class FormChanges {
  constructor(private readonly forms: FormsService) {}
  tools() {
    return [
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
