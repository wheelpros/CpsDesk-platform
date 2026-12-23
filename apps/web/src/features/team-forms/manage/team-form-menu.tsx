import type { TeamFormSummary } from "@cpsdesk/contracts";
import { useNavigate } from "@tanstack/react-router";
import { Download, Eye, Lock, LockOpen, Trash2 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import type { PopupAction } from "@/shared/ui/actions/popup-action";
import { RowMenu } from "@/shared/ui/actions/row-menu";
import { teamApi } from "../team-api";
import { DeleteTeamFormDialog } from "./delete-team-form-dialog";
import { TeamFormStateDialog } from "./team-form-state-dialog";

/** For the sender or the Director, who may read every answer too. On a phone the form's page has these. */
export function TeamFormMenu({ form }: { form: TeamFormSummary }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [task, setTask] = useState<"state" | "delete" | null>(null);
  const close = () => setTask(null);
  const actions: PopupAction[] = [
    {
      key: "open",
      label: t("forms.action.open"),
      icon: Eye,
      onSelect: () => void navigate({ to: "/forms", search: { team: true, open: form.id } }),
    },
    {
      key: "state",
      label: t(form.closed ? "teamForms.reopen" : "teamForms.close"),
      icon: form.closed ? LockOpen : Lock,
      onSelect: () => setTask("state"),
    },
    {
      key: "export",
      label: t("teamForms.export"),
      icon: Download,
      href: teamApi.exportUrl(form.id),
    },
    {
      key: "delete",
      label: t("forms.action.delete"),
      icon: Trash2,
      tone: "danger",
      onSelect: () => setTask("delete"),
    },
  ];
  return (
    <>
      <RowMenu
        label={t("forms.actionsFor", { title: isolate(form.title) })}
        title={form.title}
        actions={actions}
      />
      {task === "state" && <TeamFormStateDialog form={form} onClose={close} />}
      {task === "delete" && <DeleteTeamFormDialog form={form} onClose={close} />}
    </>
  );
}
