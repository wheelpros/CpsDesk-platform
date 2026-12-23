import { Pencil, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { PopupAction } from "@/shared/ui/actions/popup-action";

/** What opens a pop-up of its own. */
export type SentTask = "edit" | "delete";

/** What whoever manages a sent announcement can do, from its row or its detail. */
export function useSentActions(onTask: (task: SentTask) => void): Record<SentTask, PopupAction> {
  const { t } = useTranslation();
  return {
    edit: {
      key: "edit",
      label: t("announcements.sent.edit.action"),
      icon: Pencil,
      onSelect: () => onTask("edit"),
    },
    delete: {
      key: "delete",
      label: t("announcements.sent.delete.action"),
      icon: Trash2,
      tone: "danger",
      onSelect: () => onTask("delete"),
    },
  };
}
