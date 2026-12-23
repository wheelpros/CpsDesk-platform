import { Injectable } from "@nestjs/common";
import {
  formListInput,
  formFilterInput,
  formListOutput,
  formOutput,
  responseOutput,
  teamInput,
  type FormStatus,
} from "@cpsdesk/contracts";
import type { Permission } from "@cpsdesk/permissions";
import { isUuid } from "../../core/http/not-found";
import { pageFrom, pageOfItems } from "../../core/http/paging";
import { readTool } from "../mcp/registry/read-tool";
import type { StaffPrincipal } from "../mcp/access/principal";
import { FormsService } from "./build/forms.service";
import { FormResponsesService } from "./responses/form-responses.service";
const viewer = (p: StaffPrincipal, holds: ReadonlySet<Permission>) => ({
  id: p.userId,
  reviews: holds.has("forms.review"),
  readsAllResponses: holds.has("forms.responses"),
  seesAllClients: holds.has("clients.view_all"),
  // Only for deleting, which no connected app can do.
  director: false,
});

@Injectable()
export class FormReads {
  constructor(
    private readonly forms: FormsService,
    private readonly responses: FormResponsesService,
  ) {}
  tools() {
    return [
      readTool(
        "list_forms",
        "List visible client forms by status, company or title.",
        formFilterInput,
        formListOutput,
        (p, q, h) => this.list(p, q, h),
      ),
      readTool(
        "get_form",
        "Read a client form and a page of questions by form ID.",
        teamInput,
        formOutput,
        async (p, q, h) => {
          const form = await this.forms.visible(p.agencyId, viewer(p, h), q.id);
          return {
            ...form,
            questions: pageOfItems(
              form.sections.flatMap((s) => s.questions),
              q.page,
            ),
          };
        },
      ),
      readTool(
        "list_forms_awaiting_review",
        "List client forms waiting for your review.",
        formListInput,
        formListOutput,
        (p, q, h) => this.list(p, { ...q, status: "review" }, h),
        (h) => h.has("forms.review"),
      ),
      readTool(
        "list_form_responses",
        "List completed forms whose answers you can read. Each company answers once.",
        formListInput,
        formListOutput,
        (p, q, h) => this.list(p, { ...q, status: "completed" }, h, true),
      ),
      readTool(
        "get_form_response",
        "Read a page of answers by form ID. File details are excluded.",
        teamInput,
        responseOutput,
        async (p, q, h) => {
          const { response } = await this.responses.responseFor(p.agencyId, viewer(p, h), q.id);
          return { ...response, answers: pageOfItems(response.answers, q.page) };
        },
      ),
    ];
  }
  private async list(
    p: StaffPrincipal,
    query: { clientId?: string; search?: string; status?: FormStatus; page: number },
    holds: ReadonlySet<Permission>,
    answers = false,
  ) {
    const { clientId: client, page, status, search: q } = query;
    if (client !== undefined && !isUuid(client)) return pageFrom([], 0, page);
    const { items, total } = await this.forms.listFor(
      p.agencyId,
      viewer(p, holds),
      { client, page, status, q, sort: "review" },
      answers,
    );
    return pageFrom(items, total, page);
  }
}
