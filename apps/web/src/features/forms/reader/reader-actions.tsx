import type { FormDetail } from "@cpsdesk/contracts";
import { useNavigate } from "@tanstack/react-router";
import { Copy, Download, Pencil, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { formsApi } from "../forms-api";
import { useFormAction } from "./use-form-action";

/** What takes a pop-up of its own before it happens. */
export type ReaderTask = "return" | "withdraw" | "delete" | "edit";

interface ReaderActionsProps {
  form: FormDetail;
  onDone: () => void;
  onTask: (task: ReaderTask) => void;
}

export function ReaderActions({ form, onDone, onTask }: ReaderActionsProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { can } = form;
  const approve = useFormAction({
    run: () => formsApi.approve(form.id, form.version),
    done: t("forms.toast.approved"),
    onDone,
  });
  const edit = () => {
    if (form.status === "with_client") return onTask("edit");
    void navigate({ to: "/forms/$id/edit", params: { id: form.id } });
  };
  return (
    <>
      {form.status === "completed" && can.readResponse && (
        <Button variant="secondary" asChild>
          <a href={formsApi.exportUrl(form.id)} download>
            <Download aria-hidden />
            {t("forms.action.export")}
          </a>
        </Button>
      )}
      {can.sendAgain && (
        <Button
          variant="secondary"
          onClick={() => void navigate({ to: "/forms/new", search: { from: form.id } })}
        >
          <Copy aria-hidden />
          {t("forms.action.sendAgain")}
        </Button>
      )}
      {can.delete && (
        <Button variant="secondary" onClick={() => onTask("delete")}>
          <Trash2 aria-hidden />
          {t("forms.action.delete")}
        </Button>
      )}
      {can.withdraw && (
        <Button variant="secondary" onClick={() => onTask("withdraw")}>
          {t("forms.action.withdraw")}
        </Button>
      )}
      {can.edit && (
        <Button variant="secondary" onClick={edit}>
          <Pencil aria-hidden />
          {t("forms.action.edit")}
        </Button>
      )}
      {can.review && (
        <>
          <Button variant="secondary" onClick={() => onTask("return")}>
            {t("forms.action.return")}
          </Button>
          <Button
            className="max-tablet:col-span-2"
            disabled={approve.isPending}
            aria-busy={approve.isPending}
            onClick={() => approve.mutate()}
          >
            {t("forms.action.approve")}
          </Button>
        </>
      )}
    </>
  );
}
