import { Injectable } from "@nestjs/common";
import type { ClientFormPage, ClientFormsQuery } from "@cpsdesk/contracts";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { pageFrom } from "../../../core/http/paging";
import { ClientsService } from "../../clients/clients.service";
import { FormsViewerService } from "../forms-viewer";
import { ClientFormsRepository } from "./client-forms.repository";

/** The Surveys assigned and Responses sections of a client's profile. */
@Injectable()
export class ClientFormsService {
  constructor(
    private readonly clients: ClientsService,
    private readonly viewers: FormsViewerService,
    private readonly forms: ClientFormsRepository,
  ) {}

  async page(
    agencyId: string,
    user: UserRow,
    clientId: string,
    query: ClientFormsQuery,
  ): Promise<ClientFormPage> {
    const { account } = await this.clients.visible(agencyId, user, clientId);
    const viewer = await this.viewers.staffIfAllowed(agencyId, user);
    const { items, total } = await this.forms.page(agencyId, account.id, viewer, {
      page: query.page,
      answered: query.status === "answered",
    });
    return pageFrom(items, total, query.page);
  }
}
