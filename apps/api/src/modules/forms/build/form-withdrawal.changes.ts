import { Injectable } from "@nestjs/common";
import { change, requireChange } from "../../mcp/changes/change";
import { FormsService } from "./forms.service";

@Injectable()
export class FormWithdrawalChanges {
  constructor(private readonly forms: FormsService) {}

  tools() {
    return [
      change(
        "withdraw_form",
        "Take back a form the client hasn't answered yet. They can't open it any more, and answers they saved as a draft are erased. This can't be undone.",
        async ({ agency, user, actor }, { id }) => {
          const form = await this.forms.open(agency.id, user, id);
          requireChange(form.can.withdraw);
          return {
            state: form,
            names: { [id]: form.title },
            about: { client: form.client.name, author: form.author.name, status: form.status },
            apply: async () => {
              await this.forms.withdraw(agency.id, user, id, form.version, actor);
              return id;
            },
          };
        },
      ),
    ];
  }
}
