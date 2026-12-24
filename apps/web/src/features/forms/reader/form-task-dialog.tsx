import { DeleteFormDialog } from "./delete-form-dialog";
import { EditReleasedDialog } from "./edit-released-dialog";
import type { ActionableForm, FormTask } from "./use-form-actions";
import { WithdrawDialog } from "./withdraw-dialog";

const DIALOGS = {
  withdraw: WithdrawDialog,
  delete: DeleteFormDialog,
  edit: EditReleasedDialog,
} satisfies Record<FormTask, unknown>;

interface FormTaskDialogProps {
  task: FormTask;
  form: ActionableForm;
  onClose: () => void;
  onDone: () => void;
}

/** The question an action asks before it happens. */
export function FormTaskDialog({ task, ...dialog }: FormTaskDialogProps) {
  const Dialog = DIALOGS[task];
  return <Dialog {...dialog} />;
}
