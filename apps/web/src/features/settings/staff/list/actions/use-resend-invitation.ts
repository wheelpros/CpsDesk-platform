import type { StaffMember } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { toast } from "@/shared/ui/sonner";
import { staffApi } from "../../staff-api";
import { staffErrorMessage } from "../../staff-errors";
import { useStaffChange } from "../../use-staff-change";

export function useResendInvitation(person: StaffMember) {
  const { t } = useTranslation();
  const resend = useStaffChange(
    () => staffApi.resendInvitation(person.id),
    () => toast.success(t("settings.staff.resent", { email: isolate(person.email) })),
  );
  return {
    pending: resend.isPending,
    send: () =>
      resend.mutate(undefined, { onError: (error) => toast.error(staffErrorMessage(error, t)) }),
  };
}
