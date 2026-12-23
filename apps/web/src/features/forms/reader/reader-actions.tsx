import type { FormDetail } from "@cpsdesk/contracts";
import { Check, CornerUpLeft } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useIsPhone } from "@/shared/hooks/use-is-phone";
import { ActionBar } from "@/shared/ui/actions/action-bar";
import { ActionFooter } from "@/shared/ui/actions/action-footer";
import type { PopupAction } from "@/shared/ui/actions/popup-action";
import { formsApi } from "../forms-api";
import { readerActionPlan, type ReaderActionKey } from "./reader-action-plan";
import { useFormAction } from "./use-form-action";
import { useFormActions, type FormTask } from "./use-form-actions";

export type ReaderTask = "return" | FormTask;

interface ReaderActionsProps {
  form: FormDetail;
  onDone: () => void;
  onTask: (task: ReaderTask) => void;
}

/** What the person may do about a form: every action in a bar on a phone, the next step on a desktop, where the list's menu has the rest. */
export function ReaderActions({ form, onDone, onTask }: ReaderActionsProps) {
  const actions = useReaderActions({ form, onDone, onTask });
  const isPhone = useIsPhone();
  const plan = readerActionPlan(form.status, form.can);
  const main = plan.main && actions[plan.main];
  const second = plan.second && actions[plan.second];
  if (!isPhone) return <ActionFooter main={main} second={second} title={form.title} />;
  const more = plan.more.map((key) => actions[key]);
  if (main && second) return <ActionBar decision={[second, main]} actions={more} />;
  return <ActionBar actions={main ? [main, ...more] : more} />;
}

function useReaderActions({
  form,
  onDone,
  onTask,
}: ReaderActionsProps): Record<ReaderActionKey, PopupAction> {
  const { t } = useTranslation();
  const actions = useFormActions(form, onTask);
  const approve = useFormAction({
    run: () => formsApi.approve(form.id, form.version),
    done: t("forms.toast.approved"),
    onDone,
  });
  return {
    ...actions,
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
  };
}
