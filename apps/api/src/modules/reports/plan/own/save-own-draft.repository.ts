import type { UpdateOwnReport } from "@cpsdesk/contracts";
import { activityReports, eq, type TenantTx } from "@cpsdesk/db";
import type { LockedReport } from "../../access/report-writes.repository";
import { activitiesOf } from "../../parts/report-activities.repository";
import { setReviewers } from "../../parts/report-reviewers.repository";
import { isStarted } from "../../parts/report-started";
import { replaceActivities } from "../replace-activities.repository";

/** Inside the transaction that locked the report. */
export async function saveOwnDraft(tx: TenantTx, report: LockedReport, input: UpdateOwnReport) {
  const { id, agencyId } = report;
  const { title, endOfDay, activities, reviewerIds } = input;
  const started = isStarted(activities, endOfDay);
  await tx
    .update(activityReports)
    .set({
      title,
      ...endOfDay,
      startedAt: report.startedAt ?? (started ? new Date() : null),
      version: report.version + 1,
      updatedAt: new Date(),
    })
    .where(eq(activityReports.id, id));
  await replaceActivities(tx, agencyId, id, await activitiesOf(tx, id), activities);
  await setReviewers(tx, agencyId, id, reviewerIds);
}
