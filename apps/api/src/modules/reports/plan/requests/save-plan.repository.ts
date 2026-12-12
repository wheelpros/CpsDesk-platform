import type { UpdatePlan } from "@cpsdesk/contracts";
import { activityReports, eq, recordAudit, type Actor, type TenantTx } from "@cpsdesk/db";
import type { LockedReport } from "../../access/report-writes.repository";
import { replacePlan } from "./replace-plan.repository";

export async function savePlan(
  tx: TenantTx,
  report: LockedReport,
  input: UpdatePlan,
  actor: Actor,
) {
  const { title, dueDate, activities } = input;
  await tx
    .update(activityReports)
    .set({ title, dueDate, version: report.version + 1, updatedAt: new Date() })
    .where(eq(activityReports.id, report.id));
  await replacePlan(tx, report.agencyId, report.id, activities);
  await recordAudit(tx, report.agencyId, actor, {
    action: "report.plan_changed",
    targetType: "activity_report",
    targetId: report.id,
    before: { title: report.title, dueDate: report.dueDate },
    after: { title, dueDate },
  });
}
