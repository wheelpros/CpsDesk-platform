import type { ActivityReport } from "@cpsdesk/contracts";
import { Link, useNavigate } from "@tanstack/react-router";
import { EllipsisVertical, Pencil, RotateCcw, Trash2, Users } from "lucide-react";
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
import { ReopenDialog } from "./reopen-dialog";
import { ReviewersDialog } from "./reviewers-dialog";

type OpenDialog = "reviewers" | "reopen" | "remove" | null;

/** What the viewer may do around the report; nothing when they may only read or fill it in. */
export function ReportActions({ report }: { report: ActivityReport }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [dialog, setDialog] = useState<OpenDialog>(null);
  const { can } = report;
  const dialogProps = (name: OpenDialog) => ({
    report,
    open: dialog === name,
    onOpenChange: (open: boolean) => setDialog(open ? name : null),
  });
  const leave = () =>
    void navigate({
      to: "/activity-reports",
      search: { tab: report.requestedBy ? "team" : undefined },
    });

  return (
    <>
      {can.reopen && (
        <Button variant="secondary" onClick={() => setDialog("reopen")}>
          <RotateCcw aria-hidden />
          {t("reports.reopen.action")}
        </Button>
      )}
      {(can.edit || can.changeReviewers || can.withdraw) && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="secondary"
              size="icon"
              aria-label={t("reports.actionsFor", { name: report.title })}
            >
              <EllipsisVertical aria-hidden />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-48">
            {can.edit && (
              <DropdownMenuItem asChild>
                <Link to="/activity-reports/$id/edit" params={{ id: report.id }}>
                  <Pencil aria-hidden />
                  {t("reports.edit")}
                </Link>
              </DropdownMenuItem>
            )}
            {can.changeReviewers && (
              <DropdownMenuItem onSelect={() => setDialog("reviewers")}>
                <Users aria-hidden />
                {t("reports.changeReviewers.action")}
              </DropdownMenuItem>
            )}
            {can.withdraw && (
              <DropdownMenuItem variant="danger" onSelect={() => setDialog("remove")}>
                <Trash2 aria-hidden />
                {t(`${removalWords(report)}.action`)}
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
      <ReopenDialog {...dialogProps("reopen")} />
      {dialog === "reviewers" && <ReviewersDialog {...dialogProps("reviewers")} />}
      <RemoveReportDialog {...dialogProps("remove")} onRemoved={leave} />
    </>
  );
}
