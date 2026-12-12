import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { buttonVariants } from "@/shared/ui/button";
import type { ReportTab } from "../../list/reports-search";

interface CancelLinkProps {
  /** The report being edited; without one, Cancel goes back to the list. */
  reportId?: string;
  tab: ReportTab;
}

export function CancelLink({ reportId, tab }: CancelLinkProps) {
  const { t } = useTranslation();
  const className = buttonVariants({ variant: "ghost" });
  if (reportId) {
    return (
      <Link to="/activity-reports/$id" params={{ id: reportId }} className={className}>
        {t("shared.cancel")}
      </Link>
    );
  }
  return (
    <Link
      to="/activity-reports"
      search={{ tab: tab === "mine" ? undefined : tab }}
      className={className}
    >
      {t("shared.cancel")}
    </Link>
  );
}
