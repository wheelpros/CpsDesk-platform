import type { StaffMember } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { toast } from "@/shared/ui/sonner";
import { staffApi } from "../staff-api";
import { staffErrorMessage } from "../staff-errors";
import { useStaffChange } from "../use-staff-change";

interface SetActiveDialogProps {
  person: StaffMember;
  onClose: () => void;
}

/** Deactivating signs them out everywhere and keeps their work; reactivating lets them back in. */
export function SetActiveDialog({ person, onClose }: SetActiveDialogProps) {
  const { t } = useTranslation();
  const reactivating = person.status === "deactivated";
  const name = isolate(person.name);
  const change = useStaffChange(
    () => staffApi.setActive(person.id, reactivating),
    () => {
      if (reactivating) toast.success(t("settings.staff.reactivated", { name }));
      else toast.warning(t("settings.staff.deactivated", { name }));
      onClose();
    },
  );
  const key = reactivating ? "reactivate" : "deactivate";
  return (
    <ConfirmDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={t(`settings.staff.${key}Title`, { name })}
      description={t(`settings.staff.${key}Body`)}
      confirmLabel={t(`settings.staff.${key}`)}
      cancelLabel={t("shared.cancel")}
      variant={reactivating ? "success" : "danger"}
      pending={change.isPending}
      onConfirm={() => change.mutate(undefined)}
    >
      {change.isError && (
        <p role="alert" className="text-[13px] text-danger">
          {staffErrorMessage(change.error, t)}
        </p>
      )}
    </ConfirmDialog>
  );
}
