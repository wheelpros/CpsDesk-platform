import type { ReportTemplate } from "@cpsdesk/contracts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { errorMessage } from "@/shared/lib/error-message";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { FormAlert } from "@/shared/ui/form-alert";
import { toast } from "@/shared/ui/sonner";
import { reportsApi } from "../reports-api";
import { reportTemplatesQuery } from "../reports-queries";

interface DeleteTemplateDialogProps {
  template: ReportTemplate;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function DeleteTemplateDialog({ template, open, onOpenChange }: DeleteTemplateDialogProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const named = { name: isolate(template.name) };
  const deletion = useMutation({
    mutationFn: () => reportsApi.deleteTemplate(template.id),
    onSuccess: async () => {
      toast.warning(t("reports.templates.delete.done", named));
      onOpenChange(false);
      await queryClient.invalidateQueries({ queryKey: reportTemplatesQuery.queryKey });
    },
  });
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) deletion.reset();
        onOpenChange(next);
      }}
      title={t("reports.templates.delete.title")}
      description={t("reports.templates.delete.body", named)}
      confirmLabel={t("reports.templates.delete.action")}
      cancelLabel={t("shared.cancel")}
      pending={deletion.isPending}
      onConfirm={() => deletion.mutate()}
    >
      {deletion.isError && <FormAlert>{errorMessage(deletion.error, t)}</FormAlert>}
    </ConfirmDialog>
  );
}
