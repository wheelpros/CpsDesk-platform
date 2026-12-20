import type { ContentWorkStatus } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { Badge } from "@/shared/ui/badge";

const VARIANT = { todo: "neutral", in_progress: "warn", done: "success" } as const;

/** Someone's progress on a post, set by the assignee. */
export function WorkStatusPill({ status }: { status: ContentWorkStatus }) {
  const { t } = useTranslation();
  return (
    <Badge variant={VARIANT[status]} size="sm">
      {t(`content.work.${status}`)}
    </Badge>
  );
}
