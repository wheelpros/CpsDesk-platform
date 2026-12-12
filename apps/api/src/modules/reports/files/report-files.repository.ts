import { Inject, Injectable } from "@nestjs/common";
import { activityReports, and, eq, reportFiles, withTenant, type Db } from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { reportScope } from "../access/report-scope";
import type { ReportViewer } from "../access/report-viewer";

export type ReportFileRow = typeof reportFiles.$inferSelect;

@Injectable()
export class ReportFilesRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** The file, if the viewer may see its report. */
  async findVisible(
    agencyId: string,
    viewer: ReportViewer,
    fileId: string,
  ): Promise<ReportFileRow | null> {
    const [row] = await withTenant(this.db, agencyId, (tx) =>
      tx
        .select({ file: reportFiles })
        .from(reportFiles)
        .innerJoin(activityReports, eq(activityReports.id, reportFiles.reportId))
        .where(and(eq(reportFiles.id, fileId), reportScope(viewer))),
    );
    return row?.file ?? null;
  }
}
