import type { ReportRow } from "@cpsdesk/contracts";
import { Link } from "@tanstack/react-router";
import { EllipsisVertical, Eye, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { removalWords } from "../../common/removal-words";
import { RemoveReportDialog } from "../../common/remove-report-dialog";

/** Open, and for whoever planned it Edit and Withdraw, or Delete for an own draft. */
export function ReportRowMenu({ report }: { report: ReportRow }) {
  const { t } = useTranslation();
  const [removing, setRemoving] = useState(false);
  const params = { id: report.id };
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={t("reports.actionsFor", { name: report.title })}
          >
            <EllipsisVertical aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-44">
          <DropdownMenuItem asChild>
            <Link to="/activity-reports/$id" params={params}>
              <Eye aria-hidden />
              {t("reports.open")}
            </Link>
          </DropdownMenuItem>
          {report.can.edit && (
            <DropdownMenuItem asChild>
              <Link to="/activity-reports/$id/edit" params={params}>
                <Pencil aria-hidden />
                {t("reports.edit")}
              </Link>
            </DropdownMenuItem>
          )}
          {report.can.withdraw && (
            <DropdownMenuItem variant="danger" onSelect={() => setRemoving(true)}>
              <Trash2 aria-hidden />
              {t(`${removalWords(report)}.action`)}
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      <RemoveReportDialog report={report} open={removing} onOpenChange={setRemoving} />
    </>
  );
}
