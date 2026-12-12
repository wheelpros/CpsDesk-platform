import { ConflictException } from "@nestjs/common";
import { REPORT_ACTIVITY_LIMIT } from "@cpsdesk/contracts";
import { eq, reportActivities, type TenantTx } from "@cpsdesk/db";
import {
  WantedActivity,
  tooManyActivities,
  activitiesOf,
} from "../../parts/report-activities.repository";
import { hasWork } from "../../parts/report-started";
import { replaceActivities } from "../replace-activities.repository";

/**
 * The requester's new plan. What the author already worked on stays as it
 * was asked, and what the author added follows the plan untouched.
 */
export async function replacePlan(
  tx: TenantTx,
  agencyId: string,
  reportId: string,
  wanted: readonly WantedActivity[],
): Promise<void> {
  const current = await activitiesOf(tx, reportId);
  const planned = current.filter((activity) => !activity.addedByAuthor);
  const added = current.filter((activity) => activity.addedByAuthor);
  if (wanted.length + added.length > REPORT_ACTIVITY_LIMIT) throw tooManyActivities();

  const titles = new Map(wanted.map((activity) => [activity.id, activity.title]));
  if (planned.some((activity) => hasWork(activity) && titles.get(activity.id) !== activity.title)) {
    throw new ConflictException({
      code: "activity_started",
      message: "Work has started on an activity you changed. Keep it as it was.",
    });
  }
  await replaceActivities(tx, agencyId, reportId, planned, wanted);
  for (const [index, activity] of added.entries()) {
    await tx
      .update(reportActivities)
      .set({ position: wanted.length + index })
      .where(eq(reportActivities.id, activity.id));
  }
}
