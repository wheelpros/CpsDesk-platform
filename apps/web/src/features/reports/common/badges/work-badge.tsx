import type { ReportWorkStatus } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { Badge } from "@/shared/ui/badge";
import { Tone } from "./stage-badge";

export const WORK_TONES: Record<ReportWorkStatus, Tone> = {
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
