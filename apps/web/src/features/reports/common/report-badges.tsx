import type { ReportRow, ReportStage, ReportWorkStatus } from "@cpsdesk/contracts";
import { Check, CircleAlert, Clock, LifeBuoy, Pencil, Undo2, type LucideIcon } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Badge } from "@/shared/ui/badge";

type Tone = "neutral" | "warn" | "danger" | "success";

const STAGES: Record<ReportStage, { tone: Tone; icon: LucideIcon }> = {
  todo: { tone: "neutral", icon: Clock },
  progress: { tone: "neutral", icon: Pencil },
  review: { tone: "warn", icon: CircleAlert },
  changes: { tone: "danger", icon: Undo2 },
  reviewed: { tone: "success", icon: Check },
};

/** Where a report stands. */
export function StageBadge({ stage }: { stage: ReportStage }) {
  const { t } = useTranslation();
  const { tone, icon: Icon } = STAGES[stage];
  return (
    <Badge variant={tone} size="sm">
      <Icon aria-hidden />
      {t(`reports.stage.${stage}`)}
    </Badge>
  );
}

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

const WORK_TONES: Record<ReportWorkStatus, Tone> = {
  todo: "neutral",
  in_progress: "warn",
  follow_up: "warn",
  done: "success",
};

/** How far one activity is. */
export function WorkBadge({ status }: { status: ReportWorkStatus }) {
  const { t } = useTranslation();
  return (
    <Badge variant={WORK_TONES[status]} size="sm">
      {t(`reports.work.${status}`)}
    </Badge>
  );
}
