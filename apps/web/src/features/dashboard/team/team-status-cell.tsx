import type { TeamWorkItem } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { Badge } from "@/shared/ui/badge";
import { STATUS_BADGE } from "../status-tone";

/** The phase's status, and how many of its people are done when it has several. */
export function TeamStatusCell({
  item,
  showProgress,
}: {
  item: TeamWorkItem;
  showProgress: boolean;
}) {
  const { t } = useTranslation();
  return (
    <span className="flex flex-wrap items-center gap-2">
      <Badge variant={STATUS_BADGE[item.status]}>{t(`dashboard.status.${item.status}`)}</Badge>
      {showProgress && item.progress.total > 1 && (
        <span className="text-xs text-ink-muted tabular-nums">
          {t("dashboard.progress", { done: item.progress.done, total: item.progress.total })}
        </span>
      )}
    </span>
  );
}
