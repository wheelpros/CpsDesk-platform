import type { AssignmentStatus } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { Badge } from "@/shared/ui/badge";

const VARIANT = { todo: "neutral", in_progress: "warn", done: "success" } as const;

/** How far someone is on their part of a phase or post. */
export function ProgressPill({ status }: { status: AssignmentStatus }) {
  const { t } = useTranslation();
  return (
    <Badge variant={VARIANT[status]} size="sm">
      {t(`workTeam.status.${status}`)}
    </Badge>
  );
}
