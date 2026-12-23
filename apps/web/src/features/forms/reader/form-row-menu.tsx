import { Eye } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import type { PopupAction } from "@/shared/ui/actions/popup-action";
import { RowMenu } from "@/shared/ui/actions/row-menu";
import { FormTaskDialog } from "./form-task-dialog";
import { menuActions } from "./reader-action-plan";
import { useFormActions, type ActionableForm, type FormTask } from "./use-form-actions";

interface FormRowMenuProps {
  form: ActionableForm;
  onOpen: () => void;
}

/** Everything the viewer may do with a form from its list on a desktop. Approving and returning wait inside, to be read first. */
export function FormRowMenu({ form, onOpen }: FormRowMenuProps) {
  const { t } = useTranslation();
  const [task, setTask] = useState<FormTask | null>(null);
  const actions = useFormActions(form, setTask);
  const close = () => setTask(null);
  const open: PopupAction = {
    key: "open",
    label: t(form.can.review ? "forms.action.review" : "forms.action.open"),
    icon: Eye,
    onSelect: onOpen,
  };
  return (
    <>
      <RowMenu
        label={t("forms.actionsFor", { title: isolate(form.title) })}
        title={form.title}
        actions={[open, ...menuActions(form.status, form.can).map((key) => actions[key])]}
      />
      {task && <FormTaskDialog task={task} form={form} onClose={close} onDone={close} />}
    </>
  );
}
