import type { MyWorkItem } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { LeadTaskStatus } from "@/features/inquiries/slots/lead-task-status";
import { StageBadge } from "@/features/reports/common/badges/stage-badge";
import { Badge } from "@/shared/ui/badge";
import { DASHBOARD } from "../dashboard-queries";
import { STATUS_BADGE } from "../status-tone";

/** The viewer's own progress, in the terms of the task's kind. All but a lead's changes on its own page. */
export function MyStatusCell({ item, wide }: { item: MyWorkItem; wide?: boolean }) {
  const { t } = useTranslation();
  if (item.type === "report") return <StageBadge stage={item.stage} />;
  if (item.type === "inquiry") {
    return <LeadTaskStatus leadId={item.leadId} alsoRefresh={DASHBOARD} wide={wide} />;
  }
  return (
    <Badge variant={STATUS_BADGE[item.myStatus]}>{t(`dashboard.status.${item.myStatus}`)}</Badge>
  );
}
