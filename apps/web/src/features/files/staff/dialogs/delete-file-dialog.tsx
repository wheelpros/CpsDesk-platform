import type { LibraryFile } from "@cpsdesk/contracts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { errorMessage } from "@/shared/lib/error-message";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { FormAlert } from "@/shared/ui/form-alert";
import { toast } from "@/shared/ui/sonner";
import { filesApi } from "../../files-api";
import { refreshFiles } from "../../files-queries";

interface DeleteFileDialogProps {
  file: LibraryFile;
  open: boolean;
  onClose: () => void;
}

/** Permanent, and it goes from everyone it is shared with, so it's typed out. */
export function DeleteFileDialog({ file, open, onClose }: DeleteFileDialogProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const remove = useMutation({
    mutationFn: () => filesApi.remove(file.id),
    onSuccess: async () => {
      toast.warning(t("files.toast.deleted", { name: isolate(file.name) }));
      onClose();
      await refreshFiles(queryClient);
    },
  });
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(next) => {
        if (next) return;
        remove.reset();
        onClose();
      }}
      title={t("files.delete.title")}
      description={t("files.delete.body", { name: isolate(file.name) })}
      confirmLabel={t("files.delete.submit")}
      cancelLabel={t("shared.cancel")}
      word="DELETE"
      wordLabel={t("shared.typeToConfirm", { word: "DELETE" })}
      pending={remove.isPending}
      onConfirm={() => remove.mutate()}
    >
      {remove.isError && <FormAlert variant="inline">{errorMessage(remove.error, t)}</FormAlert>}
    </ConfirmDialog>
  );
}
