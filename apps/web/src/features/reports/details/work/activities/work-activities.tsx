import type { ActivityReport, ReportActivity } from "@cpsdesk/contracts";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { DetailPanel } from "@/shared/ui/detail-panel";
import { ReadActivity } from "../../read/read-activity";
import type { ReportSaves } from "../saves/use-report-saves";
import { AddActivity } from "./add-activity";
import { WorkActivity } from "./work-activity";

interface WorkActivitiesProps {
  report: ActivityReport;
  saves: ReportSaves;
}

/** Opens on the first activity that still needs its author. */
const firstToDo = (open: readonly ReportActivity[]) =>
  (open.find(({ status, verdict }) => verdict === "changes" || status !== "done") ?? open[0])?.id ??
  null;

/**
 * The activities to fill in. On a report sent back, those to fix come first
 * and the approved ones follow, locked.
 */
export function WorkActivities({ report, saves }: WorkActivitiesProps) {
  const { t } = useTranslation();
  const numberOf = new Map(report.activities.map(({ id }, index) => [id, index + 1]));
  const open = report.activities.filter(({ canWork }) => canWork);
  const locked = report.activities.filter(({ canWork }) => !canWork);
  const [openId, setOpenId] = useState(() => firstToDo(open));
  const isFixing = report.stage === "changes";

  return (
    <div className="grid gap-4">
      <DetailPanel
        id="report-activities"
        title={t(isFixing ? "reports.fill.toFix" : "reports.details.tabs.activities")}
      >
        <div className="grid gap-3">
          {open.length === 0 && (
            <p className="text-[13px] text-ink-muted">{t("reports.details.noActivities")}</p>
          )}
          <ol className="grid gap-3">
            {open.map((activity, index) => {
              const next = open[index + 1];
              return (
                <WorkActivity
                  key={activity.id}
                  reportId={report.id}
                  activity={activity}
                  number={numberOf.get(activity.id)!}
                  saves={saves}
                  open={openId === activity.id}
                  onToggle={() => setOpenId(openId === activity.id ? null : activity.id)}
                  onNext={next && (() => setOpenId(next.id))}
                />
              );
            })}
          </ol>
          {report.can.addActivity && <AddActivity report={report} onAdded={setOpenId} />}
        </div>
      </DetailPanel>
      {locked.length > 0 && (
        <DetailPanel id="report-approved" title={t("reports.fill.approved")}>
          <ol className="grid gap-3">
            {locked.map((activity) => (
              <ReadActivity
                key={activity.id}
                activity={activity}
                number={numberOf.get(activity.id)!}
              />
            ))}
          </ol>
        </DetailPanel>
      )}
    </div>
  );
}
