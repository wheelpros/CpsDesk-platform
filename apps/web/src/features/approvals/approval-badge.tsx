import type { ApprovalState } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { Badge } from "@/shared/ui/badge";

const VARIANT = {
  pending: "warn",
  approved: "success",
  changes_requested: "danger",
  edited: "neutral",
} as const;

interface ApprovalBadgeProps {
  approval: ApprovalState | null;
  size?: "sm" | "md";
}

/** Where the client's approval stands, once one was asked for. */
export function ApprovalBadge({ approval, size }: ApprovalBadgeProps) {
  const { t } = useTranslation();
  if (!approval) return null;
  return (
    <Badge variant={VARIANT[approval]} size={size}>
      {t(`approvals.state.${approval}`)}
    </Badge>
  );
}
