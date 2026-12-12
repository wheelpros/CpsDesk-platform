import type { AssignmentStatus, ReportStage } from "@cpsdesk/contracts";
import { sql } from "@cpsdesk/db";

/** The due day is for sending the report; once sent, it no longer counts. */
export const unsentDueDate = sql<string | null>`case when "activity_reports"."status" = 'open'
  then "activity_reports"."due_date"::text end`;

/** A report's stage in the dashboard's terms, for whoever it waits for: a review starts as new. */
const PROGRESS: Record<ReportStage, AssignmentStatus> = {
  todo: "todo",
  progress: "in_progress",
  review: "todo",
  changes: "in_progress",
  reviewed: "done",
};

export const reportProgress = (stage: ReportStage) => PROGRESS[stage];
