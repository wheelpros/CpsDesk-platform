import { Injectable } from "@nestjs/common";
import { LINK_OPTIONS_PER_TYPE, type LinkOption, type MessageLinkCard } from "@cpsdesk/contracts";
import type { UserRow } from "../../../../core/auth/sessions/sessions.repository";
import { FormsService } from "../../../forms/build/forms.service";
import { MyFormsService } from "../../../forms/answer/my-forms.service";
import { unlessHidden, type LinkTarget } from "../link-target";

/** Staff see forms as they build and review them; a client, as the forms sent to them. */
@Injectable()
export class FormLinkTarget implements LinkTarget {
  readonly type = "form";

  constructor(
    private readonly forms: FormsService,
    private readonly myForms: MyFormsService,
  ) {}

  async card(agencyId: string, user: UserRow, id: string): Promise<MessageLinkCard | null> {
    const open: Promise<{ title: string }> =
      user.kind === "staff"
        ? this.forms.open(agencyId, user, id)
        : this.myForms.open(agencyId, user, id);
    const form = await unlessHidden(open);
    return form && { type: this.type, id, projectId: null, title: form.title };
  }

  async options(agencyId: string, user: UserRow, search: string): Promise<LinkOption[]> {
    const query = { page: 1, q: search || undefined };
    const page =
      user.kind === "staff"
        ? await this.forms.page(agencyId, user, { ...query, sort: "review" })
        : await this.myForms.page(agencyId, user, query);
    return page.items
      .slice(0, LINK_OPTIONS_PER_TYPE)
      .map((item) => ({ type: this.type, id: item.id, projectId: null, title: item.title }));
  }
}
