import { activityReports, and, eq, type TenantTx } from "@cpsdesk/db";

/** The reports a form already made: sent twice under one key, it makes them once. */
export const madeEarlier = (tx: TenantTx, createdBy: string, idempotencyKey: string) =>
  tx
    .select({ id: activityReports.id })
    .from(activityReports)
    .where(
      and(
        eq(activityReports.createdBy, createdBy),
        eq(activityReports.idempotencyKey, idempotencyKey),
      ),
    );
