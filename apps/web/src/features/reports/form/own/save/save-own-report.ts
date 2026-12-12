import type { ActivityReport } from "@cpsdesk/contracts";
import type { FileChanges } from "@/shared/ui/files/files-field";
import { reportsApi } from "../../../reports-api";
import { ownInputOf, type OwnReportValues } from "../own-report-values";

export interface OwnReportSave {
  /** The draft being edited; none for a new one. */
  report?: ActivityReport;
  idempotencyKey: string;
  values: OwnReportValues;
  files: FileChanges;
  send: boolean;
}

export interface OwnReportSaved {
  id: string;
  /** Files the report was saved without: the report is kept, these can be tried again. */
  failedFiles: string[];
  /** Whether it went to its reviewers; null when only a draft was asked for. */
  sent: boolean | null;
}

/**
 * Saves the report, then its files, then sends it. A file that fails keeps
 * the report back as a draft, since files can't be taken off once it is sent.
 */
export async function saveOwnReport(save: OwnReportSave): Promise<OwnReportSaved> {
  const { report, values, files, idempotencyKey } = save;
  const input = ownInputOf(values);
  const { id } = report
    ? await reportsApi.updateOwn(report.id, { ...input, version: report.version })
    : await reportsApi.createOwn({ ...input, idempotencyKey });

  const failedFiles: string[] = [];
  for (const fileId of files.remove) {
    const name = report?.files.find((file) => file.id === fileId)?.name ?? fileId;
    await reportsApi.removeFile(id, fileId).catch(() => failedFiles.push(name));
  }
  for (const file of files.add) {
    await reportsApi.addFile(id, file).catch(() => failedFiles.push(file.name));
  }

  if (!save.send) return { id, failedFiles, sent: null };
  if (failedFiles.length) return { id, failedFiles, sent: false };
  const sent = await reportsApi.send(id).then(
    () => true,
    () => false,
  );
  return { id, failedFiles, sent };
}
