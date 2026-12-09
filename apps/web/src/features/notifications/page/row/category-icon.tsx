import type { NotificationCategory } from "@cpsdesk/contracts";
import {
  CalendarDays,
  ClipboardList,
  FileText,
  FolderKanban,
  FolderOpen,
  Megaphone,
  UserPlus,
  Users,
  type LucideIcon,
} from "lucide-react";

const ICONS: Record<NotificationCategory, LucideIcon> = {
  forms: ClipboardList,
  calendar: CalendarDays,
  content: FileText,
  projects: FolderKanban,
  files: FolderOpen,
  leads: UserPlus,
  clients: Users,
  announcements: Megaphone,
  reports: FileText,
};

export function CategoryIcon({ category }: { category: NotificationCategory }) {
  const Icon = ICONS[category];
  return (
    <span className="grid size-9.5 shrink-0 place-items-center rounded-full bg-brand-soft text-brand">
      <Icon className="size-4.5" aria-hidden />
    </span>
  );
}
