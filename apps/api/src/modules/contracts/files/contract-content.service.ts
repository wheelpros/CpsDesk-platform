import type { Readable } from "node:stream";
import { Injectable } from "@nestjs/common";
import type { Actor } from "@cpsdesk/db";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { isUuid, notFound } from "../../../core/http/not-found";
import { StorageService } from "../../../core/storage/storage.service";
import { ContractsViewerService } from "../contracts-viewer";
import { ContractContentRepository } from "./contract-content.repository";

/** The PDF of an uploaded contract, for whoever may read it. Checked on every request. */
@Injectable()
export class ContractContentService {
  constructor(
    private readonly viewers: ContractsViewerService,
    private readonly files: ContractContentRepository,
    private readonly storage: StorageService,
  ) {}

  async preview(
    agencyId: string,
    user: UserRow,
    id: string,
  ): Promise<{ name: string; body: Readable }> {
    const file = await this.readable(agencyId, user, id);
    const body = await this.storage.stream(file.storageKey);
    if (!body) throw notFound();
    return { name: file.name, body };
  }

  /** A short-lived link to the original, recorded before it is handed out. */
  async downloadLink(agencyId: string, user: UserRow, id: string, actor: Actor): Promise<string> {
    const file = await this.readable(agencyId, user, id);
    const link = await this.storage.downloadUrl(file.storageKey, file.name);
    await this.files.recordDownload(agencyId, file, actor);
    return link;
  }

  private async readable(agencyId: string, user: UserRow, id: string) {
    const viewer = await this.viewers.of(agencyId, user);
    const file = isUuid(id) ? await this.files.find(agencyId, viewer, id) : null;
    if (!file) throw notFound();
    return file;
  }
}
