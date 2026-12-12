import type { ActivityReport } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { FileList } from "@/shared/ui/file-list";
import { DayPanels } from "../page/day-panels";
import { ReportFiles } from "../page/report-files";
import { DayAnswers } from "./day-answers";

/** The end of day as it was written. Its author can still add files until it is reviewed. */
export function ReadDay({ report }: { report: ActivityReport }) {
  const { t } = useTranslation();
  return (
    <DayPanels
      answers={<DayAnswers day={report.endOfDay} />}
      files={
        report.can.addFiles ? (
          <ReportFiles report={report} />
        ) : (
          <FileList files={report.files} empty={t("reports.details.noFiles")} />
        )
      }
    />
  );
}
