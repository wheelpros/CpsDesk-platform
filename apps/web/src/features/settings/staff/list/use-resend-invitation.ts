import type { StaffMember } from "@cpsdesk/contracts";
import { useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { toast } from "@/shared/ui/sonner";
import { staffApi } from "../staff-api";
import { staffErrorMessage } from "../staff-errors";

export function useResendInvitation(person: StaffMember) {
  const { t } = useTranslation();
  return useMutation({
    mutationFn: () => staffApi.resendInvitation(person.id),
    onSuccess: () => toast.success(t("settings.staff.resent", { email: isolate(person.email) })),
    onError: (error) => toast.error(staffErrorMessage(error, t)),
  });
}
