import { type MyTaskType } from "@cpsdesk/contracts";
import { ClipboardCheck, FolderKanban, Inbox, Newspaper, type LucideIcon } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Badge } from "@/shared/ui/badge";

export const TYPE_ICON: Record<MyTaskType, LucideIcon> = {
  phase: FolderKanban,
  content: Newspaper,
  inquiry: Inbox,
  report: ClipboardCheck,
};

/** What kind of work a task is. */
export function TaskTypeBadge({ type }: { type: MyTaskType }) {
  const { t } = useTranslation();
  const Icon = TYPE_ICON[type];
  return (
    <Badge variant="neutral" size="sm">
      <Icon className="size-3.5" aria-hidden />
      {t(`dashboard.type.${type}`)}
    </Badge>
  );
}
