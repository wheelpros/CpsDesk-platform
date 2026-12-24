import { zodResolver } from "@hookform/resolvers/zod";
import type { StaffMember } from "@cpsdesk/contracts";
import { useForm } from "react-hook-form";
import { Trans, useTranslation } from "react-i18next";
import { z } from "zod";
import { isolate } from "@/shared/lib/bidi";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import { toast } from "@/shared/ui/sonner";
import { StaffFormDialog } from "../../form/staff-form-dialog";
import { emailRefusal, workEmail } from "../../form/work-email";
import { staffApi } from "../../staff-api";
import { staffErrorMessage } from "../../staff-errors";
import { useStaffChange } from "../../use-staff-change";
import { WaitingEmail } from "./waiting-email";

interface ChangeEmailDialogProps {
  person: StaffMember;
  onClose: () => void;
}

/**
 * Corrects someone's email. Until they have joined, a new invitation goes out;
 * after that they confirm the new address themselves before it counts.
 */
export function ChangeEmailDialog({ person, onClose }: ChangeEmailDialogProps) {
  const { t } = useTranslation();
  const hasJoined = person.status === "active";
  const form = useForm<{ email: string }>({
    resolver: zodResolver(
      z.object({
        email: workEmail.refine(
          (email) => email.toLowerCase() !== person.email.toLowerCase(),
          "settings.staffChanges.email.same",
        ),
      }),
    ),
    mode: "onBlur",
    reValidateMode: "onBlur",
    defaultValues: { email: "" },
  });
  const save = useStaffChange(
    ({ email }: { email: string }) => staffApi.changeEmail(person.id, email),
    () => {
      const email = isolate(form.getValues("email").trim());
      toast.success(
        t(hasJoined ? "settings.staffChanges.email.requested" : "settings.staff.resent", { email }),
      );
      onClose();
    },
  );
  const submit = form.handleSubmit((values) =>
    save.mutate(values, {
      onError: (error) => {
        const message = emailRefusal(error);
        if (message) form.setError("email", { message }, { shouldFocus: true });
      },
    }),
  );
  const { errors, isDirty } = form.formState;

  return (
    <StaffFormDialog
      title={t("settings.staffChanges.email.title", { name: isolate(person.name) })}
      description={
        hasJoined ? (
          <Trans
            t={t}
            i18nKey="settings.staffChanges.email.joinedBody"
            values={{ email: person.email }}
            components={{ email: <span dir="ltr" className="font-bold text-ink" /> }}
          />
        ) : (
          t("settings.staffChanges.email.invitedBody")
        )
      }
      submitLabel={t(
        hasJoined
          ? "settings.staffChanges.email.sendLink"
          : "settings.staffChanges.email.sendInvitation",
      )}
      changed={isDirty}
      pending={save.isPending}
      error={save.isError && !emailRefusal(save.error) && staffErrorMessage(save.error, t)}
      onSubmit={submit}
      onClose={onClose}
    >
      {person.pendingEmail && (
        <WaitingEmail person={person} email={person.pendingEmail} onDone={onClose} />
      )}
      <FormField
        label={t("settings.staffChanges.email.label")}
        error={errors.email && t(errors.email.message!)}
      >
        {({ id, describedBy, isInvalid }) => (
          <Input
            id={id}
            type="email"
            dir="ltr"
            autoComplete="off"
            aria-required
            aria-describedby={describedBy}
            aria-invalid={isInvalid || undefined}
            {...form.register("email", { onChange: () => form.clearErrors("email") })}
          />
        )}
      </FormField>
    </StaffFormDialog>
  );
}
