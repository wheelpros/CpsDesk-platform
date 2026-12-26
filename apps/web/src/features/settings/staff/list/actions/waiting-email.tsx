import type { StaffMember } from "@cpsdesk/contracts";
import { Trans, useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { Button } from "@/shared/ui/button";
import { FormAlert } from "@/shared/ui/form-alert";
import { toast } from "@/shared/ui/sonner";
import { staffApi } from "../../staff-api";
import { staffErrorMessage } from "../../staff-errors";
import { useStaffChange } from "../../use-staff-change";

interface WaitingEmailProps {
  person: StaffMember;
  email: string;
  onDone: () => void;
}

/** An address still to be confirmed, and the way to take it back. */
export function WaitingEmail({ person, email, onDone }: WaitingEmailProps) {
  const { t } = useTranslation();
  const withdraw = useStaffChange(
    () => staffApi.cancelEmailChange(person.id),
    () => {
      toast.warning(t("settings.staffChanges.email.withdrawn", { name: isolate(person.name) }));
      onDone();
    },
  );
  return (
    <div className="grid justify-items-start gap-2.5 rounded-xl border border-line p-3.5 text-[13px]">
      <p className="wrap-anywhere">
        <Trans
          t={t}
          i18nKey="settings.staffChanges.email.waiting"
          values={{ email }}
          components={{ email: <span dir="ltr" className="font-bold" /> }}
        />
      </p>
      <Button
        type="button"
        size="sm"
        variant="secondary"
        disabled={withdraw.isPending}
        aria-busy={withdraw.isPending}
        onClick={() => withdraw.mutate(undefined)}
      >
        {t("settings.staffChanges.email.withdraw")}
      </Button>
      {withdraw.isError && (
        <FormAlert variant="inline">{staffErrorMessage(withdraw.error, t)}</FormAlert>
      )}
    </div>
  );
}
