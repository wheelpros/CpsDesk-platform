import { Injectable } from "@nestjs/common";
import {
  CONTRACT_DEFAULT_REMINDER,
  type ContractDetail,
  type ContractVersion,
  type UploadContract,
} from "@cpsdesk/contracts";
import { afterCommit, type Actor } from "@cpsdesk/db";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { notFound } from "../../../core/http/not-found";
import { StorageService } from "../../../core/storage/storage.service";
import type { SpooledUpload } from "../../../core/storage/upload/spool-upload";
import {
  columnsOf,
  ContractWritesRepository,
  type ContractFileColumns,
} from "../build/contract-writes.repository";
import { ContractsService } from "../build/contracts.service";
import { notAllowed } from "../contract-errors";
import { ContractsViewerService } from "../contracts-viewer";
import { ContractOptionsService } from "../options/contract-options.service";
import { PDF_TYPE, pdfNameOf } from "./contract-pdf";

const NO_TEXT = { fields: {}, sections: [], own: [] };

/** Contracts that arrive as a PDF: one to be signed here, or one both sides signed on paper. */
@Injectable()
export class ContractFilesService {
  constructor(
    private readonly viewers: ContractsViewerService,
    private readonly contracts: ContractsService,
    private readonly options: ContractOptionsService,
    private readonly writes: ContractWritesRepository,
    private readonly storage: StorageService,
  ) {}

  /** Before the body is read, so someone who may not upload doesn't send a file for nothing. */
  async checkUploader(agencyId: string, user: UserRow): Promise<void> {
    await this.viewers.creator(agencyId, user);
  }

  async checkReplacer(agencyId: string, user: UserRow, id: string): Promise<void> {
    const { contract } = await this.contracts.permitted(agencyId, user, id, "edit");
    if (contract.source !== "pdf") throw notAllowed();
  }

  async upload(
    agencyId: string,
    user: UserRow,
    upload: SpooledUpload,
    { source, ...about }: UploadContract,
    actor: Actor,
  ): Promise<ContractDetail> {
    const viewer = await this.viewers.creator(agencyId, user);
    const { firstParty, secondParty } = await this.options.parties(agencyId, user, about.clientId);
    const draft = { ...about, firstParty, secondParty, text: NO_TEXT };
    const id = await this.keeping(agencyId, upload, (file) =>
      this.writes.create(
        agencyId,
        {
          ...columnsOf(draft),
          ...file,
          source,
          // Paper is signed already: there is nothing to send, only its end to be reminded of.
          ...(source === "paper" && {
            status: "signed",
            releasedAt: new Date(),
            reminderDays: CONTRACT_DEFAULT_REMINDER,
          }),
        },
        { viewer, user, actor },
      ),
    );
    if (!id) throw notFound();
    return this.contracts.visible(agencyId, viewer, id);
  }

  async replace(
    agencyId: string,
    user: UserRow,
    id: string,
    upload: SpooledUpload,
    { version }: ContractVersion,
    actor: Actor,
  ): Promise<ContractDetail> {
    const old = await this.keeping(agencyId, upload, (file) =>
      this.writes.replaceFile(agencyId, { id, version }, file, actor),
    );
    if (old) await afterCommit(() => this.storage.removeQuietly([old]));
    return this.contracts.open(agencyId, user, id);
  }

  /** Stores the PDF for `save`, and erases it again when nothing was saved. */
  private async keeping<T>(
    agencyId: string,
    upload: SpooledUpload,
    save: (file: ContractFileColumns) => Promise<T>,
  ): Promise<T> {
    const fileName = await pdfNameOf(upload);
    const { key } = await this.storage.putSpooled(agencyId, "contracts", upload, PDF_TYPE);
    try {
      return await save({
        fileName,
        fileSizeBytes: upload.sizeBytes,
        fileSha256: upload.sha256,
        fileStorageKey: key,
      });
    } catch (error) {
      await this.storage.removeQuietly([key]);
      throw error;
    }
  }
}
