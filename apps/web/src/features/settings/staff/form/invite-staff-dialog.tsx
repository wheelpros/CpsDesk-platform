import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { toast } from "@/shared/ui/sonner";
import { staffApi } from "../staff-api";
import { staffErrorMessage } from "../staff-errors";
import { useStaffChange } from "../use-staff-change";
import { StaffFields } from "./staff-fields";
import { StaffFormDialog } from "./staff-form-dialog";
import { inviteForm, staffFormValues, type StaffForm } from "./staff-form-schema";
import { emailRefusal } from "./work-email";

/** Invites someone: they get an email to set a password. */
export function InviteStaffDialog({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const form = useForm<StaffForm>({
    resolver: zodResolver(inviteForm),
    mode: "onBlur",
    reValidateMode: "onBlur",
    defaultValues: staffFormValues(null),
  });
  const invite = useStaffChange(staffApi.invite, () => {
    toast.success(t("settings.staff.invited", { email: isolate(form.getValues("email").trim()) }));
    onClose();
  });
  const submit = form.handleSubmit((values) =>
    invite.mutate(values, {
      onError: (error) => {
        const message = emailRefusal(error);
        if (message) form.setError("email", { message }, { shouldFocus: true });
      },
    }),
  );
  return (
    <StaffFormDialog
      title={t("settings.staff.inviteTitle")}
      description={t("settings.staff.inviteDescription")}
      submitLabel={t("settings.staff.send")}
      changed={form.formState.isDirty}
      pending={invite.isPending}
      error={invite.isError && !emailRefusal(invite.error) && staffErrorMessage(invite.error, t)}
      onSubmit={submit}
      onClose={onClose}
    >
      <StaffFields form={form} person={null} />
    </StaffFormDialog>
  );
}
