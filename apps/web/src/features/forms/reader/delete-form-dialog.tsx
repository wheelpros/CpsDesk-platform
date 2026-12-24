import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { ExportFirst } from "../common/export-first";
import { formsApi } from "../forms-api";
import { formResponseQuery } from "../forms-queries";
import { useFormAction } from "./use-form-action";
import type { ActionableForm } from "./use-form-actions";

interface DeleteFormDialogProps {
  form: ActionableForm;
  onClose: () => void;
  onDone: () => void;
}

/** Permanent, answers included, so it's typed out and an answered form can be exported first. */
export function DeleteFormDialog({ form, onClose, onDone }: DeleteFormDialogProps) {
  const { t } = useTranslation();
  const isAnswered = form.status === "completed";
  const readsAnswers = isAnswered && form.can.readResponse;
  const response = useQuery({ ...formResponseQuery(form.id), enabled: readsAnswers });
  const removal = useFormAction({
    run: () => formsApi.delete(form.id, form.version),
    done: t("forms.delete.done", { title: isolate(form.title) }),
    kind: "warning",
    onDone,
  });
  return (
    <ConfirmDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={t("forms.delete.title")}
      description={t(isAnswered ? "forms.delete.bodyAnswered" : "forms.delete.body", {
        title: isolate(form.title),
        names: isolate(response.data?.submittedBy ?? form.client.name),
      })}
      confirmLabel={t("forms.delete.submit")}
      cancelLabel={t("shared.cancel")}
      word="DELETE"
      wordLabel={t("shared.typeToConfirm", { word: "DELETE" })}
      pending={removal.isPending}
      confirmDisabled={readsAnswers && response.isPending}
      onConfirm={() => removal.mutate()}
    >
      {readsAnswers && <ExportFirst href={formsApi.exportUrl(form.id)} />}
    </ConfirmDialog>
  );
}
