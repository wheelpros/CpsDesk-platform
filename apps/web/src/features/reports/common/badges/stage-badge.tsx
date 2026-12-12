import type { ReportStage } from "@cpsdesk/contracts";
import { Check, CircleAlert, Clock, Pencil, Undo2, type LucideIcon } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Badge } from "@/shared/ui/badge";

export type Tone = "neutral" | "warn" | "danger" | "success";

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
