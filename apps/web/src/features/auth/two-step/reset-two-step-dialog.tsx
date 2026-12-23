import { useMutation, useQueryClient, type QueryKey } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { errorMessage } from "@/shared/lib/error-message";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { FormAlert } from "@/shared/ui/form-alert";
import { toast } from "@/shared/ui/sonner";
import { manageTwoStepApi } from "./two-step-api";

interface ResetTwoStepDialogProps {
  person: { id: string; name: string };
  /** The lists that show whether there is anything to reset. */
  refreshes: QueryKey;
  onClose: () => void;
}

/** The Director letting back in someone who lost their phone and recovery codes. */
export function ResetTwoStepDialog({ person, refreshes, onClose }: ResetTwoStepDialogProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const name = isolate(person.name);
  const reset = useMutation({
    mutationFn: () => manageTwoStepApi.reset(person.id),
    onSuccess: () => {
      toast.warning(t("twoStep.reset.done", { name }));
      onClose();
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: refreshes }),
  });
  return (
    <ConfirmDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={t("twoStep.reset.title", { name })}
      description={t("twoStep.reset.body")}
      confirmLabel={t("twoStep.reset.action")}
      cancelLabel={t("shared.cancel")}
      pending={reset.isPending}
      onConfirm={() => reset.mutate()}
    >
      {reset.isError && <FormAlert>{errorMessage(reset.error, t)}</FormAlert>}
    </ConfirmDialog>
  );
}
