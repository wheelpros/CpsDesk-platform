import type { TeamWorkItem } from "@cpsdesk/contracts";
import {
  activityReports,
  alias,
  and,
  asc,
  eq,
  or,
  sql,
  userPhotos,
  users,
  type TenantTx,
} from "@cpsdesk/db";
import { isOverdue, reportStage, teamScope } from "../../reports/access/report-scope";
import type { ReportViewer } from "../../reports/access/report-viewer";
import { unsentDueDate } from "./report-progress";

export type ReportTask = Pick<
  TeamWorkItem & { type: "report" },
  "reportId" | "title" | "authorName" | "stage" | "dueDate" | "overdue"
>;

export interface PersonRow {
  userId: string;
  name: string;
  role: string | null;
  photoSha256: string | null;
}

export interface TeamReportRow extends ReportTask {
  waitingFor: PersonRow[];
}

export const authors = alias(users, "report_authors");

/** The author until the report is sent, then its reviewers. */
export const isWaitedFor = sql`case "activity_reports"."status"
  when 'open' then ${users.id} = "activity_reports"."author_user_id"
  else exists (select 1 from report_reviewers rr
    where rr.report_id = "activity_reports"."id" and rr.user_id = ${users.id}) end`;

/** Reports within the viewer's reach that are late or waiting for review, and who they wait for. */
export async function teamReports(tx: TenantTx, viewer: ReportViewer): Promise<TeamReportRow[]> {
  const rows = await tx
    .select({
      report: {
        reportId: activityReports.id,
        title: activityReports.title,
        authorName: authors.name,
        stage: reportStage,
        dueDate: unsentDueDate,
        overdue: isOverdue,
      },
      person: {
        userId: users.id,
        name: users.name,
        role: users.role,
      },
      photoSha256: userPhotos.sha256,
    })
    .from(activityReports)
    .leftJoin(authors, eq(authors.id, activityReports.authorUserId))
    .leftJoin(users, and(eq(users.status, "active"), isWaitedFor))
    .leftJoin(userPhotos, eq(userPhotos.userId, users.id))
    .where(and(teamScope(viewer), or(isOverdue, eq(activityReports.status, "sent"))))
    .orderBy(asc(users.name), asc(users.id));

  const reports = new Map<string, TeamReportRow>();
  for (const { report, person, photoSha256 } of rows) {
    const task = reports.get(report.reportId) ?? { ...report, waitingFor: [] };
    if (person) task.waitingFor.push({ ...person, photoSha256 });
    reports.set(report.reportId, task);
  }
  return [...reports.values()];
}
