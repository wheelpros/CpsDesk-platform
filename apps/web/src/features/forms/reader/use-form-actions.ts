import type { FormDetail } from "@cpsdesk/contracts";
import { useNavigate } from "@tanstack/react-router";
import { Copy, Download, Pencil, Trash2, Undo2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { PopupAction } from "@/shared/ui/actions/popup-action";
import { formsApi } from "../forms-api";
import type { FormActionKey } from "./reader-action-plan";

/** What a list's row and the open form both know, enough to act on it. */
export type ActionableForm = Pick<
  FormDetail,
  "id" | "title" | "status" | "client" | "version" | "can"
>;

/** What takes a pop-up of its own before it happens. */
export type FormTask = "withdraw" | "delete" | "edit";

/** The actions a form's pop-up and its row in a list share. */
export function useFormActions(
  form: ActionableForm,
  onTask: (task: FormTask) => void,
): Record<FormActionKey, PopupAction> {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const edit = () => {
    if (form.status === "with_client") return onTask("edit");
    void navigate({ to: "/forms/$id/edit", params: { id: form.id } });
  };
  return {
    edit: { key: "edit", label: t("forms.action.edit"), icon: Pencil, onSelect: edit },
    export: {
      key: "export",
      label: t("forms.action.export"),
      shortLabel: t("forms.action.short.export"),
      icon: Download,
      href: formsApi.exportUrl(form.id),
    },
    sendAgain: {
      key: "sendAgain",
      label: t("forms.action.sendAgain"),
      shortLabel: t("forms.action.short.sendAgain"),
      icon: Copy,
      onSelect: () => void navigate({ to: "/forms/new", search: { from: form.id } }),
    },
    withdraw: {
      key: "withdraw",
      label: t("forms.action.withdraw"),
      icon: Undo2,
      onSelect: () => onTask("withdraw"),
    },
    delete: {
      key: "delete",
      label: t("forms.action.delete"),
      icon: Trash2,
      tone: "danger",
      onSelect: () => onTask("delete"),
    },
  };
}
