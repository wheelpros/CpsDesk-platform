import { Injectable } from "@nestjs/common";
import type { FormResponse } from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { isUuid, notFound } from "../../../core/http/not-found";
import { StorageService } from "../../../core/storage/storage.service";
import { FormsViewerService, type StaffFormsViewer } from "../forms-viewer";
import { FormResponsesRepository, type ReadableResponse } from "./form-responses.repository";
import { responseSheet } from "./response-sheet";

export interface ExportedResponse {
  fileName: string;
  body: Buffer;
}

/** A client's answers, for the staff who may read them. */
@Injectable()
export class FormResponsesService {
  constructor(
    private readonly viewers: FormsViewerService,
    private readonly responses: FormResponsesRepository,
    private readonly storage: StorageService,
  ) {}

  async read(agencyId: string, user: UserRow, formId: string): Promise<FormResponse> {
    return (await this.readable(agencyId, user, formId)).response;
  }

  async export(
    agency: AgencyRow,
    user: UserRow,
    formId: string,
    actor: Actor,
  ): Promise<ExportedResponse> {
    const found = await this.readable(agency.id, user, formId);
    const locale = user.locale ?? agency.defaultLocale;
    const body = await responseSheet(found, locale);
    await this.responses.recordExport(agency.id, formId, actor);
    return { fileName: `${found.title}.xlsx`, body };
  }

  /** A short-lived link to the file, recorded before it is handed out. */
  async downloadLink(
    agencyId: string,
    user: UserRow,
    formId: string,
    fileId: string,
    actor: Actor,
  ): Promise<string> {
    const viewer = await this.viewers.staff(agencyId, user);
    const file =
      isUuid(formId) && isUuid(fileId)
        ? await this.responses.findFile(agencyId, viewer, formId, fileId)
        : null;
    if (!file) throw notFound();
    const link = await this.storage.downloadUrl(file.storageKey, file.name);
    await this.responses.recordDownload(agencyId, file, actor);
    return link;
  }

  private async readable(
    agencyId: string,
    user: UserRow,
    formId: string,
  ): Promise<ReadableResponse> {
    const viewer = await this.viewers.staff(agencyId, user);
    return this.responseFor(agencyId, viewer, formId);
  }
  async responseFor(agencyId: string, viewer: StaffFormsViewer, formId: string) {
    const found = isUuid(formId) ? await this.responses.find(agencyId, viewer, formId) : null;
    if (!found) throw notFound();
    return found;
  }
}
