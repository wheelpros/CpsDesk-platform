import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { errorMessage } from "@/shared/lib/error-message";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { toast } from "@/shared/ui/sonner";
import { projectsApi } from "./projects-api";
import { PROJECTS } from "./projects-queries";

interface DeleteProjectDialogProps {
  project: { id: string; title: string };
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDeleted?: () => void;
}

/** Permanent, so it's typed out: the project, its phases and every file on them. */
export function DeleteProjectDialog({
  project,
  open,
  onOpenChange,
  onDeleted,
}: DeleteProjectDialogProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const remove = useMutation({
    mutationFn: () => projectsApi.delete(project.id),
    onSuccess: async () => {
      toast.warning(t("projects.deleted", { name: isolate(project.title) }));
      onOpenChange(false);
      onDeleted?.();
      await queryClient.invalidateQueries({ queryKey: PROJECTS });
    },
  });
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) remove.reset();
        onOpenChange(next);
      }}
      title={t("projects.deleteTitle")}
      description={t("projects.deleteBody", { name: isolate(project.title) })}
      confirmLabel={t("projects.delete")}
      cancelLabel={t("shared.cancel")}
      word="DELETE"
      wordLabel={t("shared.typeToConfirm", { word: "DELETE" })}
      pending={remove.isPending}
      onConfirm={() => remove.mutate()}
    >
      {remove.isError && (
        <p role="alert" className="text-[13px] text-danger">
          {errorMessage(remove.error, t, {}, "projects.deleteFailed")}
        </p>
      )}
    </ConfirmDialog>
  );
}
