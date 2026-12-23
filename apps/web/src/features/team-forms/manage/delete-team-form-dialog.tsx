import { useMutation, useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { errorMessage } from "@/shared/lib/error-message";
import { formatList } from "@/shared/lib/lists";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { toast } from "@/shared/ui/sonner";
import { ExportFirst } from "../../forms/common/export-first";
import { teamApi, teamFormQuery, useRefreshTeamForms } from "../team-api";

const NAMES_SHOWN = 5;

interface DeleteTeamFormDialogProps {
  form: { id: string; title: string };
  onClose: () => void;
  /** Runs once it is gone, before the lists load again. */
  onDeleted?: () => Promise<void>;
}

/** For the sender or the Director. Permanent, answers included, so it first says whose they are. */
export function DeleteTeamFormDialog({ form, onClose, onDeleted }: DeleteTeamFormDialogProps) {
  const { t, i18n } = useTranslation();
  const refresh = useRefreshTeamForms();
  const detail = useQuery(teamFormQuery(form.id));
  const answeredBy = detail.data?.answeredBy ?? [];
  const isAnswered = answeredBy.length > 0;
  const unnamed = answeredBy.length - NAMES_SHOWN;
  const names = [
    ...answeredBy.slice(0, NAMES_SHOWN).map(isolate),
    ...(unnamed > 0 ? [t("forms.delete.more", { count: unnamed })] : []),
  ];
  const removal = useMutation({
    mutationFn: () => teamApi.delete(form.id, answeredBy.length),
    onSuccess: async () => {
      onClose();
      toast.warning(t("forms.delete.done", { title: isolate(form.title) }));
      await onDeleted?.();
      await refresh();
    },
    onError: (error) => {
      onClose();
      toast.error(
        errorMessage(error, t, { 404: "forms.errors.gone", 409: "forms.errors.changed" }),
      );
      void refresh();
    },
  });
  const warning = t(isAnswered ? "forms.delete.bodyAnswered" : "forms.delete.body", {
    title: isolate(form.title),
    names: formatList(names, i18n.language),
  });
  const unknown = detail.isError ? errorMessage(detail.error, t) : t("loading");
  return (
    <ConfirmDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={t("forms.delete.title")}
      description={detail.data ? warning : unknown}
      confirmLabel={t("forms.delete.submit")}
      cancelLabel={t("shared.cancel")}
      word="DELETE"
      wordLabel={t("shared.typeToConfirm", { word: "DELETE" })}
      pending={removal.isPending}
      confirmDisabled={!detail.data}
      onConfirm={() => removal.mutate()}
    >
      {isAnswered && <ExportFirst href={teamApi.exportUrl(form.id)} />}
    </ConfirmDialog>
  );
}
