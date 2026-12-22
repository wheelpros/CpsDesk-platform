import type { ApprovalState, ContentStage } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { ApprovalBadge } from "@/features/approvals/approval-badge";
import { Badge } from "@/shared/ui/badge";

const STAGE_VARIANT = {
  draft: "neutral",
  awaiting: "warn",
  scheduled: "warn",
  live: "success",
} as const;

/** Draft, Waiting for the client, Scheduled or Live. */
export function StageBadge({ stage, size }: { stage: ContentStage; size?: "sm" | "md" }) {
  const { t } = useTranslation();
  return (
    <Badge variant={STAGE_VARIANT[stage]} size={size}>
      {t(`content.stage.${stage}`)}
    </Badge>
  );
}

/** The client's last answer, once one was asked for. A pending ask shows as the stage instead. */
export function AnswerBadge({
  approval,
  size,
}: {
  approval: ApprovalState | null;
  size?: "sm" | "md";
}) {
  return approval === "pending" ? null : <ApprovalBadge approval={approval} size={size} />;
}
