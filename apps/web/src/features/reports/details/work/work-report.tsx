import type { ActivityReport } from "@cpsdesk/contracts";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { LeaveDialog } from "@/shared/ui/leave-dialog";
import { SendDialog } from "../../common/send-dialog";
import { dayValuesOf } from "../../day/day-values";
import { reportsApi } from "../../reports-api";
import { ReportLayout } from "../page/report-layout";
import { WorkActivities } from "./activities/work-activities";
import { missingBeforeSend } from "./missing-before-send";
import { useAutosave } from "./saves/use-autosave";
import { useReportSaves } from "./saves/use-report-saves";
import { useSendReport } from "./use-send-report";
import { WorkDay } from "./work-day";
import { WorkFooter } from "./work-footer";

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
          <WorkDay
            report={report}
            day={day}
            priorityError={missing === "reports.day.priorityRequired" ? t(missing) : undefined}
          />
        }
        footer={
          <WorkFooter
            saves={saves}
            isFixing={isFixing}
            problem={missing ? t(missing) : asking ? null : problem}
            pending={isPending}
            onSend={askToSend}
          />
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
