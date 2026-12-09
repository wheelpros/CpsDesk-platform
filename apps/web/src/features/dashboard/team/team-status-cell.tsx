import type { TeamWorkItem } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { Badge } from "@/shared/ui/badge";
import { STATUS_BADGE } from "../status-tone";

/** The phase's status. */
export function TeamStatusCell({ item }: { item: TeamWorkItem }) {
  const { t } = useTranslation();
  return <Badge variant={STATUS_BADGE[item.status]}>{t(`dashboard.status.${item.status}`)}</Badge>;
}
