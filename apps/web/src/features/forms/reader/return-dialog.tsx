import { FORM_NOTE_MAX_LENGTH, type FormDetail } from "@cpsdesk/contracts";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { FormField } from "@/shared/ui/form-field";
import { Textarea } from "@/shared/ui/textarea";
import { formsApi } from "../forms-api";
import { SheetDialog } from "@/shared/ui/sheet-dialog";
import { useFormAction } from "./use-form-action";

interface TaskDialogProps {
  form: FormDetail;
  /** Back to the form. */
  onClose: () => void;
  onDone: () => void;
}

/** Sends a form back to its author, with what should change. */
export function ReturnDialog({ form, onClose, onDone }: TaskDialogProps) {
  const { t } = useTranslation();
  const [note, setNote] = useState("");
  const [tried, setTried] = useState(false);
  const sendBack = useFormAction({
    run: () => formsApi.sendBack(form.id, form.version, note.trim()),
    done: t("forms.toast.returned"),
    kind: "warning",
    onDone,
  });
  const submit = () => {
    setTried(true);
    if (note.trim()) sendBack.mutate();
  };
  return (
    <SheetDialog
      title={t("forms.return.title")}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t("shared.cancel")}
          </Button>
          <Button disabled={sendBack.isPending} aria-busy={sendBack.isPending} onClick={submit}>
            {t("forms.return.submit")}
          </Button>
        </>
      }
    >
      <FormField
        label={t("forms.return.note")}
        error={tried && !note.trim() ? t("forms.return.missing") : undefined}
      >
        {({ id, describedBy, isInvalid }) => (
          <Textarea
            id={id}
            dir="auto"
            rows={4}
            maxLength={FORM_NOTE_MAX_LENGTH}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            aria-describedby={describedBy}
            aria-invalid={isInvalid}
            className="max-tablet:text-base"
          />
        )}
      </FormField>
    </SheetDialog>
  );
}
