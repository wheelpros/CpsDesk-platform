import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { errorMessage } from "@/shared/lib/error-message";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { toast } from "@/shared/ui/sonner";
import { projectsApi } from "./projects-api";
import { PROJECTS } from "./projects-queries";

interface DeletePhaseDialogProps {
  projectId: string;
  phase: { id: string; title: string };
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDeleted?: () => void;
}

/** Permanent, so it's typed out: the phase, its team and its files. */
export function DeletePhaseDialog({
  projectId,
  phase,
  open,
  onOpenChange,
  onDeleted,
}: DeletePhaseDialogProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const remove = useMutation({
    mutationFn: () => projectsApi.deletePhase(projectId, phase.id),
    onSuccess: async () => {
      toast.warning(t("projects.phases.deleted", { name: isolate(phase.title) }));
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
      title={t("projects.phases.deleteTitle")}
      description={t("projects.phases.deleteBody", { name: isolate(phase.title) })}
      confirmLabel={t("projects.phases.delete")}
      cancelLabel={t("shared.cancel")}
      word="DELETE"
      wordLabel={t("shared.typeToConfirm", { word: "DELETE" })}
      pending={remove.isPending}
      onConfirm={() => remove.mutate()}
    >
      {remove.isError && (
        <p role="alert" className="text-[13px] text-danger">
          {errorMessage(remove.error, t, {}, "projects.phases.deleteFailed")}
        </p>
      )}
    </ConfirmDialog>
  );
}
