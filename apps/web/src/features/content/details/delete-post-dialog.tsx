import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { errorMessage } from "@/shared/lib/error-message";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { FormAlert } from "@/shared/ui/form-alert";
import { toast } from "@/shared/ui/sonner";
import { contentApi } from "../content-api";
import { CONTENT } from "../content-queries";

interface DeletePostDialogProps {
  post: { id: string; title: string };
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDeleted?: () => void;
}

/** Permanent, with its pictures and files, so it's typed out. */
export function DeletePostDialog({ post, open, onOpenChange, onDeleted }: DeletePostDialogProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const removal = useMutation({
    mutationFn: () => contentApi.delete(post.id),
    onSuccess: async () => {
      toast.warning(t("content.delete.done", { name: isolate(post.title) }));
      onOpenChange(false);
      onDeleted?.();
      await queryClient.invalidateQueries({ queryKey: CONTENT });
    },
  });
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) removal.reset();
        onOpenChange(next);
      }}
      title={t("content.delete.title")}
      description={t("content.delete.body", { name: isolate(post.title) })}
      confirmLabel={t("content.delete.action")}
      cancelLabel={t("shared.cancel")}
      word="DELETE"
      wordLabel={t("shared.typeToConfirm", { word: "DELETE" })}
      pending={removal.isPending}
      onConfirm={() => removal.mutate()}
    >
      {removal.isError && (
        <FormAlert variant="inline">
          {errorMessage(removal.error, t, {}, "content.delete.failed")}
        </FormAlert>
      )}
    </ConfirmDialog>
  );
}
