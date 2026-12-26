import type { StaffMember } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { FormAlert } from "@/shared/ui/form-alert";
import { toast } from "@/shared/ui/sonner";
import { staffApi } from "../../staff-api";
import { staffErrorMessage } from "../../staff-errors";
import { useStaffChange } from "../../use-staff-change";
import { HandoverPanel } from "./handover-panel";
import { useStaffHandover } from "./use-staff-handover";

interface SetActiveDialogProps {
  person: StaffMember;
  onClose: () => void;
}

/** Deactivating signs them out everywhere and hands their work over, or keeps it in their name. */
export function SetActiveDialog({ person, onClose }: SetActiveDialogProps) {
  const { t } = useTranslation();
  const reactivating = person.status === "deactivated";
  const name = isolate(person.name);
  const handover = useStaffHandover(person, !reactivating);
  const change = useStaffChange(
    () =>
      staffApi.setActive(person.id, { active: reactivating, handOverToId: handover.successorId }),
    () => {
      if (reactivating) toast.success(t("settings.staff.reactivated", { name }));
      else if (handover.successor)
        toast.warning(
          t("settings.staffChanges.handOver.done", { name, to: isolate(handover.successor.name) }),
        );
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
      confirmDisabled={!reactivating && handover.holdings.isPending}
      onConfirm={() => change.mutate(undefined)}
    >
      {!reactivating && <HandoverPanel {...handover} />}
      {change.isError && (
        <FormAlert variant="inline">{staffErrorMessage(change.error, t)}</FormAlert>
      )}
    </ConfirmDialog>
  );
}
