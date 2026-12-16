import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { errorMessage } from "@/shared/lib/error-message";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { FormAlert } from "@/shared/ui/form-alert";
import { toast } from "@/shared/ui/sonner";
import { PROJECTS } from "../projects-queries";

interface DeleteDialogProps {
  /** Where the words are: "projects" or "projects.phases". */
  copy: "projects" | "projects.phases";
  name: string;
  remove: () => Promise<unknown>;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDeleted?: () => void;
}

/** Permanent, so it's typed out. */
export function DeleteDialog({
  copy,
  name,
  remove,
  open,
  onOpenChange,
  onDeleted,
}: DeleteDialogProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const removal = useMutation({
    mutationFn: remove,
    onSuccess: async () => {
      toast.warning(t(`${copy}.deleted`, { name: isolate(name) }));
      onOpenChange(false);
      onDeleted?.();
      await queryClient.invalidateQueries({ queryKey: PROJECTS });
    },
  });
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) removal.reset();
        onOpenChange(next);
      }}
      title={t(`${copy}.deleteTitle`)}
      description={t(`${copy}.deleteBody`, { name: isolate(name) })}
      confirmLabel={t(`${copy}.delete`)}
      cancelLabel={t("shared.cancel")}
      word="DELETE"
      wordLabel={t("shared.typeToConfirm", { word: "DELETE" })}
      pending={removal.isPending}
      onConfirm={() => removal.mutate()}
    >
      {removal.isError && (
        <FormAlert variant="inline">
          {errorMessage(removal.error, t, {}, `${copy}.deleteFailed`)}
        </FormAlert>
      )}
    </ConfirmDialog>
  );
}
