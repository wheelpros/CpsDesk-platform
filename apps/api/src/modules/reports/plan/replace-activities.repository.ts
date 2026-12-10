import { eq, inArray, reportActivities, type TenantTx } from "@cpsdesk/db";
import { ActivityRow, WantedActivity } from "../parts/report-activities.repository";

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
