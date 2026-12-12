import type { ActivityReport } from "@cpsdesk/contracts";
import { DayFields } from "../../day/day-fields";
import type { DayValues } from "../../day/day-values";
import { DayPanels } from "../page/day-panels";
import { ReportFiles } from "../page/report-files";
import { DayAnswers } from "../read/day-answers";
import type { Autosave } from "./saves/use-autosave";

interface WorkDayProps {
  report: ActivityReport;
  day: Autosave<DayValues>;
  priorityError?: string;
}

/** The end of day to fill in; once the report was sent, only its files can change. */
export function WorkDay({ report, day, priorityError }: WorkDayProps) {
  return (
    <DayPanels
      answers={
        report.can.writeEndOfDay ? (
          <div className="grid gap-4.5">
            <DayFields
              value={day.value}
              onChange={(change) =>
                "challengePriority" in change ? day.choose(change) : day.change(change)
              }
              onBlur={day.commit}
              priorityError={priorityError}
            />
          </div>
        ) : (
          <DayAnswers day={report.endOfDay} />
        )
      }
      files={<ReportFiles report={report} />}
    />
  );
}
