import type { AuditArea } from "@cpsdesk/contracts";
import {
  CalendarDays,
  ClipboardCheck,
  ClipboardList,
  FileText,
  FolderKanban,
  FolderOpen,
  History,
  ListChecks,
  Megaphone,
  Settings,
  UserPlus,
  UserRound,
  Users,
  type LucideIcon,
} from "lucide-react";

const ICONS: Record<AuditArea, LucideIcon> = {
  clients: Users,
  projects: FolderKanban,
  phases: ListChecks,
  content: FileText,
  forms: ClipboardList,
  inquiries: UserPlus,
  meetings: CalendarDays,
  files: FolderOpen,
  announcements: Megaphone,
  reports: ClipboardCheck,
  account: UserRound,
  settings: Settings,
};

export const areaIcon = (area: AuditArea | null): LucideIcon => (area ? ICONS[area] : History);

/** The area's icon on a soft tint, at the start of a phone row. */
export function AreaIcon({ area }: { area: AuditArea | null }) {
  const Icon = areaIcon(area);
  return (
    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-soft text-brand">
      <Icon className="size-4" aria-hidden />
    </span>
  );
}
