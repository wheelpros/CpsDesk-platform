import { ConflictException } from "@nestjs/common";
import { REPORT_ACTIVITY_LIMIT, type ActivityWork, type PlannedActivity } from "@cpsdesk/contracts";
import { asc, eq, inArray, reportActivities, type TenantTx } from "@cpsdesk/db";
import { hasWork } from "./report-started";

type ActivityRow = typeof reportActivities.$inferSelect;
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

/** Makes the report's activities the wanted ones, in their order; an id that isn't among them is new. */
export async function replaceActivities(
  tx: TenantTx,
  agencyId: string,
  reportId: string,
  current: readonly ActivityRow[],
  wanted: readonly WantedActivity[],
): Promise<void> {
  const known = new Set(current.map((activity) => activity.id));
  const kept = new Set(wanted.flatMap(({ id }) => (id && known.has(id) ? [id] : [])));
  const dropped = current.filter((activity) => !kept.has(activity.id));
  if (dropped.length) {
    await tx.delete(reportActivities).where(
      inArray(
        reportActivities.id,
        dropped.map((activity) => activity.id),
      ),
    );
  }
  for (const [position, { id, ...values }] of wanted.entries()) {
    if (id && kept.delete(id)) {
      await tx
        .update(reportActivities)
        .set({ ...values, position })
        .where(eq(reportActivities.id, id));
    } else {
      await tx.insert(reportActivities).values({ ...values, agencyId, reportId, position });
    }
  }
}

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
