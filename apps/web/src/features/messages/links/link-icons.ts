import type { MessageLinkType } from "@cpsdesk/contracts";
import { ClipboardList, FolderKanban, ListChecks, Newspaper, type LucideIcon } from "lucide-react";

export const LINK_ICONS: Record<MessageLinkType, LucideIcon> = {
  project: FolderKanban,
  phase: ListChecks,
  post: Newspaper,
  form: ClipboardList,
};
