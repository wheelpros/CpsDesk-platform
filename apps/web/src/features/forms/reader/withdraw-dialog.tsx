import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { formsApi } from "../forms-api";
import { useFormAction } from "./use-form-action";
import type { ActionableForm } from "./use-form-actions";

interface WithdrawDialogProps {
  form: ActionableForm;
  onClose: () => void;
  onDone: () => void;
}

export function WithdrawDialog({ form, onClose, onDone }: WithdrawDialogProps) {
  const { t } = useTranslation();
  const withdraw = useFormAction({
    run: () => formsApi.withdraw(form.id, form.version),
    done: t("forms.toast.withdrawn"),
    kind: "warning",
    onDone,
  });
  const body = form.status === "with_client" ? "bodyWithClient" : "body";
  return (
    <ConfirmDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={t("forms.withdraw.title")}
      description={t(`forms.withdraw.${body}`, { title: isolate(form.title) })}
      confirmLabel={t("forms.withdraw.submit")}
      cancelLabel={t("shared.cancel")}
      pending={withdraw.isPending}
      onConfirm={() => withdraw.mutate()}
    />
  );
}
