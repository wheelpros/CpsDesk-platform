import { ConflictException } from "@nestjs/common";
import { REPORT_FILE_LIMIT } from "@cpsdesk/contracts";
import { and, count, eq, reportFiles, type TenantTx } from "@cpsdesk/db";
import { notFound } from "../../../core/http/not-found";
import type { PutResult } from "../../../core/storage/storage.service";
import type { LockedReport } from "../access/report-writes.repository";
import { touch } from "../parts/report-state.repository";

export type NewReportFile = PutResult & { name: string; contentType: string };

/** The report is locked, so two uploads can't both take the last place. */
export async function addFile(tx: TenantTx, report: LockedReport, file: NewReportFile) {
  const [held] = await tx
    .select({ n: count() })
    .from(reportFiles)
    .where(eq(reportFiles.reportId, report.id));
  if (held!.n >= REPORT_FILE_LIMIT) {
    throw new ConflictException({
      code: "files_full",
      message: `A report can have up to ${REPORT_FILE_LIMIT} files`,
    });
  }
  await tx.insert(reportFiles).values({
    agencyId: report.agencyId,
    reportId: report.id,
    name: file.name,
    contentType: file.contentType,
    sizeBytes: file.sizeBytes,
    sha256: file.sha256,
    storageKey: file.key,
  });
  await touch(tx, report);
}

/** Answers the stored object to erase after the commit. */
export async function removeFile(
  tx: TenantTx,
  report: LockedReport,
  fileId: string,
): Promise<string> {
  const [removed] = await tx
    .delete(reportFiles)
    .where(and(eq(reportFiles.id, fileId), eq(reportFiles.reportId, report.id)))
    .returning({ key: reportFiles.storageKey });
  if (!removed) throw notFound();
  return removed.key;
}
