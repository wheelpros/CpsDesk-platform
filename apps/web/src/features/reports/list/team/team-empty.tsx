import type { ReportOptions } from "@cpsdesk/contracts";
import { ClipboardCheck, SearchX } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { EmptyState } from "@/shared/ui/empty-state";
import { NewReportLink } from "../new-report-link";

interface TeamEmptyProps {
  can: ReportOptions["can"];
  /** Given while filters are on, which may be why nothing shows. */
  onClear?: () => void;
}

export function TeamEmpty({ can, onClear }: TeamEmptyProps) {
  const { t } = useTranslation();
  if (onClear) {
    return (
      <EmptyState
        icon={SearchX}
        title={t("reports.empty.noMatch.title")}
        body={t("reports.empty.noMatch.body")}
        action={
          <Button variant="secondary" onClick={onClear}>
            {t("reports.filters.clear")}
          </Button>
        }
      />
    );
  }
  return (
    <EmptyState
      icon={ClipboardCheck}
      title={t("reports.empty.team.title")}
      body={t("reports.empty.team.body")}
      action={can.request && <NewReportLink tab="team" can={can} variant="secondary" />}
    />
  );
}
