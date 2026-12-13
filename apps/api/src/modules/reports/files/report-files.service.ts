import { Injectable } from "@nestjs/common";
import type { ActivityReport } from "@cpsdesk/contracts";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { isUuid, notFound } from "../../../core/http/not-found";
import type { Upload } from "../../../core/storage/upload/read-upload";
import { StorageService } from "../../../core/storage/storage.service";
import { canAddFiles, canRemoveFiles } from "../access/report-rules";
import { ReportViewerService } from "../access/report-viewer";
import { ReportWritesRepository } from "../access/report-writes.repository";
import { requireRight } from "../access/require-right";
import { ReportReader } from "../open/report-reader";
import { addFile, removeFile } from "./file-changes.repository";
import { prepareFile } from "./prepare-file";
import { ReportFilesRepository, type ReportFileRow } from "./report-files.repository";

/**
 * A report's files. Bytes go to storage before the row is written and are
 * taken back out if it can't be; a removed file's object goes after the commit.
 */
@Injectable()
export class ReportFilesService {
  constructor(
    private readonly viewers: ReportViewerService,
    private readonly writes: ReportWritesRepository,
    private readonly reader: ReportReader,
    private readonly files: ReportFilesRepository,
    private readonly storage: StorageService,
  ) {}

  async add(
    agencyId: string,
    user: UserRow,
    reportId: string,
    upload: Upload,
  ): Promise<ActivityReport> {
    const viewer = await this.viewers.of(agencyId, user);
    // Checked before anything is stored, and again under the lock.
    const current = await this.reader.open(agencyId, viewer, reportId);
    requireRight(current.can.addFiles);
    const { bytes, name, contentType } = await prepareFile(upload);
    const put = await this.storage.put(agencyId, `reports/${reportId}`, bytes, contentType);
    await this.writes
      .change(agencyId, viewer, reportId, { allowed: canAddFiles }, (tx, report) =>
        addFile(tx, report, { ...put, name, contentType }),
      )
      .catch(async (error: unknown) => {
        await this.storage.removeQuietly([put.key]);
        throw error;
      });
    return this.reader.open(agencyId, viewer, reportId);
  }

  async remove(
    agencyId: string,
    user: UserRow,
    reportId: string,
    fileId: string,
  ): Promise<ActivityReport> {
    if (!isUuid(fileId)) throw notFound();
    const viewer = await this.viewers.of(agencyId, user);
    const check = { allowed: canRemoveFiles };
    const key = await this.writes.change(agencyId, viewer, reportId, check, (tx, report) =>
      removeFile(tx, report, fileId),
    );
    await this.storage.removeQuietly([key]);
    return this.reader.open(agencyId, viewer, reportId);
  }

  async download(
    agencyId: string,
    user: UserRow,
    fileId: string,
  ): Promise<{ file: ReportFileRow; bytes: Buffer }> {
    const viewer = await this.viewers.of(agencyId, user);
    const file = isUuid(fileId) ? await this.files.findVisible(agencyId, viewer, fileId) : null;
    const bytes = file ? await this.storage.read(file.storageKey) : null;
    if (!file || !bytes) throw notFound();
    return { file, bytes };
  }
}
