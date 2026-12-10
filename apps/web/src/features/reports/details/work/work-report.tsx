import type { ActivityReport } from "@cpsdesk/contracts";
import { Send } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { FormAlert } from "@/shared/ui/form-alert";
import { LeaveDialog } from "@/shared/ui/leave-dialog";
import { SendDialog } from "../../common/send-dialog";
import { DayFields } from "../../day/day-fields";
import { dayValuesOf } from "../../day/day-values";
import { FormBar } from "../../form/common/form-bar";
import { reportsApi } from "../../reports-api";
import { DayPanels } from "../page/day-panels";
import { ReportFiles } from "../page/report-files";
import { ReportLayout } from "../page/report-layout";
import { DayAnswers } from "../read/day-answers";
import { missingBeforeSend } from "./missing-before-send";
import { SaveStatus } from "./saves/save-status";
import { useAutosave } from "./saves/use-autosave";
import { useReportSaves } from "./saves/use-report-saves";
import { useSendReport } from "./use-send-report";
import { WorkActivities } from "./work-activities";

/** A report its author fills in, or fixes after a review. Everything saves as they go. */
export function WorkReport({ report }: { report: ActivityReport }) {
  const { t } = useTranslation();
  const saves = useReportSaves(report.id);
  const day = useAutosave({
    saves,
    part: "end-of-day",
    saved: dayValuesOf(report.endOfDay),
    send: (value) => reportsApi.saveEndOfDay(report.id, value),
  });
  const { send, isPending, reset, problem } = useSendReport(report.id, saves);
  const [asking, setAsking] = useState(false);
  const [tried, setTried] = useState(false);
  const isFixing = report.stage === "changes";
  const missing = tried ? missingBeforeSend(report, day.value) : null;

  function askToSend() {
    setTried(true);
    if (missingBeforeSend(report, day.value)) return;
    if (isFixing) return send();
    setAsking(true);
  }

  return (
    <>
      <ReportLayout
        report={report}
        activities={<WorkActivities report={report} saves={saves} />}
        endOfDay={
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
                    priorityError={
                      missing === "reports.day.priorityRequired" ? t(missing) : undefined
                    }
                  />
                </div>
              ) : (
                <DayAnswers day={report.endOfDay} />
              )
            }
            files={<ReportFiles report={report} />}
          />
        }
        footer={
          <>
            {(missing || (problem && !asking)) && (
              <FormAlert>{missing ? t(missing) : problem}</FormAlert>
            )}
            <FormBar
              start={
                <span className="text-[13px] text-ink-muted max-tablet:hidden">
                  {t(isFixing ? "reports.fill.fixNote" : "reports.fill.note")}
                </span>
              }
            >
              <SaveStatus state={saves.state} onRetry={saves.retry} />
              <Button
                onClick={askToSend}
                disabled={isPending || saves.state === "failed"}
                aria-busy={isPending}
              >
                <Send aria-hidden className="rtl:-scale-x-100" />
                {t(isFixing ? "reports.send.again" : "reports.send.action")}
              </Button>
            </FormBar>
          </>
        }
      />
      <SendDialog
        open={asking}
        onOpenChange={(open) => {
          if (!open) reset();
          setAsking(open);
        }}
        activities={report.activities}
        onSend={send}
        pending={isPending || saves.state === "saving"}
        problem={saves.state === "failed" ? t("reports.fill.notSaved") : problem}
      />
      <LeaveDialog
        when={saves.hasUnsaved}
        title={t("reports.fill.leave.title")}
        body={t("reports.fill.leave.body")}
      />
    </>
  );
}
