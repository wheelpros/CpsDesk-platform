import type { StaffMember } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { FormAlert } from "@/shared/ui/form-alert";
import { toast } from "@/shared/ui/sonner";
import { staffApi } from "../../staff-api";
import { staffErrorMessage } from "../../staff-errors";
import { useStaffChange } from "../../use-staff-change";

interface CancelInvitationDialogProps {
  person: StaffMember;
  onClose: () => void;
}

/** Takes back an invitation nobody used, with the person it was for. */
export function CancelInvitationDialog({ person, onClose }: CancelInvitationDialogProps) {
  const { t } = useTranslation();
  const name = isolate(person.name);
  const cancel = useStaffChange(
    () => staffApi.cancelInvitation(person.id),
    () => {
      toast.warning(t("settings.staffChanges.cancelInvitation.done", { name }));
      onClose();
    },
  );
  return (
    <ConfirmDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={t("settings.staffChanges.cancelInvitation.title", { name })}
      description={t("settings.staffChanges.cancelInvitation.body")}
      confirmLabel={t("settings.staffChanges.cancelInvitation.action")}
      cancelLabel={t("settings.staffChanges.cancelInvitation.keep")}
      pending={cancel.isPending}
      onConfirm={() => cancel.mutate(undefined)}
    >
      {cancel.isError && (
        <FormAlert variant="inline">{staffErrorMessage(cancel.error, t)}</FormAlert>
      )}
    </ConfirmDialog>
  );
}
