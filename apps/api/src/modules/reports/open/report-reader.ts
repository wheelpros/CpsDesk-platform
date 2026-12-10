import { Injectable } from "@nestjs/common";
import type { ActivityReport } from "@cpsdesk/contracts";
import { isUuid, notFound } from "../../../core/http/not-found";
import type { ReportViewer } from "../access/report-viewer";
import { presentReport } from "./report-view";
import { ReportRepository } from "./report.repository";

/** One report as the viewer sees it; every change answers with it. */
@Injectable()
export class ReportReader {
  constructor(private readonly reports: ReportRepository) {}

  /** The same 404 whether it isn't there, isn't theirs to see, or the id is malformed. */
  async open(agencyId: string, viewer: ReportViewer, reportId: string): Promise<ActivityReport> {
    const record = isUuid(reportId) ? await this.reports.find(agencyId, viewer, reportId) : null;
    if (!record) throw notFound();
    return presentReport(viewer, record);
  }
}
