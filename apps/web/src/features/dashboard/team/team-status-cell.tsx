import type { TeamWorkItem } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { StageBadge } from "@/features/reports/common/badges/stage-badge";
import { Badge } from "@/shared/ui/badge";
import { STATUS_BADGE } from "../status-tone";

/** Where the task stands; a report says whether it waits for its author or a review. */
export function TeamStatusCell({ item }: { item: TeamWorkItem }) {
  const { t } = useTranslation();
  if (item.type === "report") return <StageBadge stage={item.stage} />;
  return <Badge variant={STATUS_BADGE[item.status]}>{t(`dashboard.status.${item.status}`)}</Badge>;
}
