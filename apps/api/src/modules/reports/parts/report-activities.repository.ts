import { ConflictException } from "@nestjs/common";
import { REPORT_ACTIVITY_LIMIT, type ActivityWork, type PlannedActivity } from "@cpsdesk/contracts";
import { asc, eq, reportActivities, type TenantTx } from "@cpsdesk/db";

export type ActivityRow = typeof reportActivities.$inferSelect;

export type WantedActivity = PlannedActivity & Partial<ActivityWork> & { id?: string };

export const tooManyActivities = () =>
  new ConflictException(`A report can have up to ${REPORT_ACTIVITY_LIMIT} activities`);

export const activitiesOf = (tx: TenantTx, reportId: string): Promise<ActivityRow[]> =>
  tx
    .select()
    .from(reportActivities)
    .where(eq(reportActivities.reportId, reportId))
    .orderBy(asc(reportActivities.position), asc(reportActivities.id));

export async function addActivities(
  tx: TenantTx,
  agencyId: string,
  reportId: string,
  activities: readonly WantedActivity[],
): Promise<void> {
  if (!activities.length) return;
  await tx.insert(reportActivities).values(
    activities.map(({ title, details, status, outcome }, position) => ({
      agencyId,
      reportId,
      position,
      title,
      details,
      status,
      outcome,
    })),
  );
}
