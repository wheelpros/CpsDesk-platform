import type { FormDetail } from "@cpsdesk/contracts";
import { useNavigate } from "@tanstack/react-router";
import { Check, Copy, CornerUpLeft, Download, Pencil, Trash2, Undo2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useIsPhone } from "@/shared/hooks/use-is-phone";
import { ActionBar } from "@/shared/ui/actions/action-bar";
import { ActionFooter } from "@/shared/ui/actions/action-footer";
import type { PopupAction } from "@/shared/ui/actions/popup-action";
import { formsApi } from "../forms-api";
import { readerActionPlan, type ReaderActionKey } from "./reader-action-plan";
import { useFormAction } from "./use-form-action";

/** What takes a pop-up of its own before it happens. */
export type ReaderTask = "return" | "withdraw" | "delete" | "edit";

interface ReaderActionsProps {
  form: FormDetail;
  onDone: () => void;
  onTask: (task: ReaderTask) => void;
}

/** What the person may do about a form: every action in a bar on a phone, the rest under More on a desktop. */
export function ReaderActions({ form, onDone, onTask }: ReaderActionsProps) {
  const actions = useReaderActions({ form, onDone, onTask });
  const isPhone = useIsPhone();
  const plan = readerActionPlan(form.status, form.can);
  const more = plan.more.map((key) => actions[key]);
  const main = plan.main && actions[plan.main];
  const second = plan.second && actions[plan.second];
  if (!isPhone) return <ActionFooter main={main} second={second} more={more} title={form.title} />;
  if (main && second) return <ActionBar decision={[second, main]} actions={more} />;
  return <ActionBar actions={main ? [main, ...more] : more} />;
}

function useReaderActions({
  form,
  onDone,
  onTask,
}: ReaderActionsProps): Record<ReaderActionKey, PopupAction> {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const approve = useFormAction({
    run: () => formsApi.approve(form.id, form.version),
    done: t("forms.toast.approved"),
    onDone,
  });
  const edit = () => {
    if (form.status === "with_client") return onTask("edit");
    void navigate({ to: "/forms/$id/edit", params: { id: form.id } });
  };
  return {
    approve: {
      key: "approve",
      label: t("forms.action.approve"),
      shortLabel: t("forms.action.short.approve"),
      icon: Check,
      pending: approve.isPending,
      onSelect: () => approve.mutate(),
    },
    return: {
      key: "return",
      label: t("forms.action.return"),
      icon: CornerUpLeft,
      onSelect: () => onTask("return"),
    },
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
