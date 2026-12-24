import { useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { errorMessage } from "@/shared/lib/error-message";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { toast } from "@/shared/ui/sonner";
import { teamApi, useRefreshTeamForms } from "../team-api";

interface TeamFormStateDialogProps {
  form: { id: string; closed: boolean };
  onClose: () => void;
}

/** Closes an open form, or opens a closed one again. */
export function TeamFormStateDialog({ form, onClose }: TeamFormStateDialogProps) {
  const { t } = useTranslation();
  const refresh = useRefreshTeamForms();
  const state = useMutation({
    mutationFn: () => teamApi.state(form.id, !form.closed),
    onSuccess: (changed) => {
      onClose();
      if (changed.closed) toast.warning(t("teamForms.closed"));
      else toast.success(t("teamForms.open"));
      void refresh(changed);
    },
    onError: (error) => {
      onClose();
      toast.error(errorMessage(error, t));
      void refresh();
    },
  });
  const label = t(form.closed ? "teamForms.reopen" : "teamForms.close");
  return (
    <ConfirmDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={label}
      description={t(form.closed ? "teamForms.reopenHint" : "teamForms.closeHint")}
      confirmLabel={label}
      cancelLabel={t("shared.cancel")}
      variant="primary"
      onConfirm={() => state.mutate()}
      pending={state.isPending}
    />
  );
}
