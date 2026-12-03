import type { ContentApproval, ContentStage } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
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

const APPROVAL_VARIANT = {
  pending: "warn",
  approved: "success",
  changes_requested: "danger",
  edited: "neutral",
} as const;

/** The client's last answer, once one was asked for. A pending ask shows as the stage instead. */
export function ApprovalBadge({
  approval,
  size,
}: {
  approval: ContentApproval | null;
  size?: "sm" | "md";
}) {
  const { t } = useTranslation();
  if (!approval || approval === "pending") return null;
  return (
    <Badge variant={APPROVAL_VARIANT[approval]} size={size}>
      {t(`content.approval.${approval}`)}
    </Badge>
  );
}
