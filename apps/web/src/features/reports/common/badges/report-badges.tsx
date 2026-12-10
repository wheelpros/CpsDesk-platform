import type { ReportRow } from "@cpsdesk/contracts";
import { LifeBuoy } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Badge } from "@/shared/ui/badge";
import { StageBadge } from "./stage-badge";

/** A report's stage and, on the team's list, whether its author asked for help. */
export function ReportBadges({
  report,
  withHelp,
}: {
  report: Pick<ReportRow, "stage" | "needsHelp">;
  withHelp: boolean;
}) {
  const { t } = useTranslation();
  return (
    <span className="flex flex-wrap gap-1.5">
      <StageBadge stage={report.stage} />
      {withHelp && report.needsHelp && (
        <Badge variant="danger" size="sm">
          <LifeBuoy aria-hidden />
          {t("reports.needsHelp")}
        </Badge>
      )}
    </span>
  );
}
