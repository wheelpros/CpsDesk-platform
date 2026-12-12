import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { DetailPanel } from "@/shared/ui/detail-panel";

interface DayPanelsProps {
  answers: ReactNode;
  files: ReactNode;
}

/** The end-of-day answers beside the report's files. */
export function DayPanels({ answers, files }: DayPanelsProps) {
  const { t } = useTranslation();
  return (
    <div className="grid items-start gap-4 wide:grid-cols-2">
      <DetailPanel id="report-day" title={t("reports.details.tabs.endOfDay")}>
        {answers}
      </DetailPanel>
      <DetailPanel id="report-files" title={t("reports.day.files")}>
        {files}
      </DetailPanel>
    </div>
  );
}
