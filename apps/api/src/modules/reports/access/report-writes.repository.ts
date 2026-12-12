import { ConflictException, ForbiddenException, Inject, Injectable } from "@nestjs/common";
import {
  activityReports,
  and,
  eq,
  REPORT_STATUSES,
  withTenant,
  type Db,
  type TenantTx,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { isUuid, notFound } from "../../../core/http/not-found";
import type { ReportFacts } from "./report-rules";
import { isReviewer, reportScope } from "./report-scope";
import type { ReportViewer } from "./report-viewer";

export type LockedReport = typeof activityReports.$inferSelect & { isReviewer: boolean };
type Rule = (viewer: ReportViewer, report: ReportFacts) => boolean;

export const reportChanged = () =>
  new ConflictException({
    code: "report_changed",
    message: "This report changed. Reload to see where it stands.",
  });

/**
 * The one way an existing report is changed. The report is locked and the rule
 * is checked against what it is at that moment, so two people can't both act
 * on the same state: the second is told it changed.
 */
@Injectable()
export class ReportWritesRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async change<T>(
    agencyId: string,
    viewer: ReportViewer,
    reportId: string,
    check: { allowed: Rule; version?: number },
    write: (tx: TenantTx, report: LockedReport) => Promise<T>,
  ): Promise<T> {
    if (!isUuid(reportId)) throw notFound();
    return withTenant(this.db, agencyId, async (tx) => {
      const [found] = await tx
        .select({ report: activityReports, isReviewer: isReviewer(viewer.id) })
        .from(activityReports)
        .where(and(eq(activityReports.id, reportId), reportScope(viewer)))
        .for("update");
      if (!found) throw notFound();
      const report = { ...found.report, isReviewer: found.isReviewer };
      if (!check.allowed(viewer, report)) throw refusal(viewer, report, check.allowed);
      if (check.version !== undefined && check.version !== report.version) throw reportChanged();
      return write(tx, report);
    });
  }
}

/** Refused for where the report stands now, or refused to this person whatever it does. */
function refusal(viewer: ReportViewer, report: ReportFacts, allowed: Rule) {
  const couldOnce = REPORT_STATUSES.some((status) =>
    allowed(viewer, { ...report, status, startedAt: null }),
  );
  return couldOnce ? reportChanged() : new ForbiddenException("You can't do that to this report");
}
