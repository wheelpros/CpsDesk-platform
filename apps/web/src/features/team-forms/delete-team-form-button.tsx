import type { TeamFormDetail } from "@cpsdesk/contracts";
import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { Trash2 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { errorMessage } from "@/shared/lib/error-message";
import { formatList } from "@/shared/lib/lists";
import { Button } from "@/shared/ui/button";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { toast } from "@/shared/ui/sonner";
import { ExportFirst } from "../forms/common/export-first";
import { teamApi, useRefreshTeamForms } from "./team-api";

const NAMES_SHOWN = 5;

/** For the sender or the Director. Permanent, answers included. */
export function DeleteTeamFormButton({ form }: { form: TeamFormDetail }) {
  const { t, i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const refresh = useRefreshTeamForms();
  const answeredBy = form.answeredBy ?? [];
  const isAnswered = answeredBy.length > 0;
  const unnamed = answeredBy.length - NAMES_SHOWN;
  const names = [
    ...answeredBy.slice(0, NAMES_SHOWN).map(isolate),
    ...(unnamed > 0 ? [t("forms.delete.more", { count: unnamed })] : []),
  ];
  const removal = useMutation({
    mutationFn: () => teamApi.delete(form.id, answeredBy.length),
    onSuccess: async () => {
      setOpen(false);
      toast.warning(t("forms.delete.done", { title: isolate(form.title) }));
      await navigate({ to: "/forms", search: { team: true } });
      await refresh();
    },
    onError: (error) => {
      setOpen(false);
      toast.error(
        errorMessage(error, t, { 404: "forms.errors.gone", 409: "forms.errors.changed" }),
      );
      void refresh();
    },
  });
  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        <Trash2 aria-hidden />
        {t("forms.action.delete")}
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={t("forms.delete.title")}
        description={t(isAnswered ? "forms.delete.bodyAnswered" : "forms.delete.body", {
          title: isolate(form.title),
          names: formatList(names, i18n.language),
        })}
        confirmLabel={t("forms.delete.submit")}
        cancelLabel={t("shared.cancel")}
        word="DELETE"
        wordLabel={t("shared.typeToConfirm", { word: "DELETE" })}
        pending={removal.isPending}
        onConfirm={() => removal.mutate()}
      >
        {isAnswered && <ExportFirst href={teamApi.exportUrl(form.id)} />}
      </ConfirmDialog>
    </>
  );
}
