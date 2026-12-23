import { useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useCan } from "@/features/auth/use-session";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import type { ActionableForm } from "./use-form-actions";

interface EditReleasedDialogProps {
  form: ActionableForm;
  onClose: () => void;
}

/** Says what editing does to a form its client can already answer. */
export function EditReleasedDialog({ form, onClose }: EditReleasedDialogProps) {
  const { t } = useTranslation();
  const can = useCan();
  const navigate = useNavigate();
  return (
    <ConfirmDialog
      open
      onOpenChange={(open) => !open && onClose()}
      variant="primary"
      title={t("forms.editReleased.title")}
      description={t(
        can("forms.review") ? "forms.editReleased.reviewer" : "forms.editReleased.author",
      )}
      confirmLabel={t("forms.editReleased.submit")}
      cancelLabel={t("shared.cancel")}
      onConfirm={() => void navigate({ to: "/forms/$id/edit", params: { id: form.id } })}
    />
  );
}
