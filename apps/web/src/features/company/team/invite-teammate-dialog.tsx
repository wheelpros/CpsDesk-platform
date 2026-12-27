import { zodResolver } from "@hookform/resolvers/zod";
import { isolate } from "@/shared/lib/bidi";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { UserPlus } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { z } from "zod";
import { JOB_TITLE_MAX_LENGTH } from "@cpsdesk/contracts";
import { emailField } from "@/features/auth/fields";
import { errorMessage } from "@/shared/lib/error-message";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/shared/ui/dialog";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import { toast } from "@/shared/ui/sonner";
import { companyApi, TEAM } from "../company-api";

const inviteForm = z.object({
  email: emailField,
  jobTitle: z.string().trim().max(JOB_TITLE_MAX_LENGTH, "shared.tooLong"),
});
type InviteForm = z.infer<typeof inviteForm>;

/** The owner asks a colleague to join. The link works for 3 days. */
export function InviteTeammateDialog({ disabled }: { disabled: boolean }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const form = useForm<InviteForm>({
    resolver: zodResolver(inviteForm),
    mode: "onBlur",
    defaultValues: { email: "", jobTitle: "" },
  });
  const invite = useMutation({
    mutationFn: (values: InviteForm) => companyApi.invite(values),
    onSuccess: (team, { email }) => {
      queryClient.setQueryData(TEAM, team);
      toast.success(t("companySettings.team.invited", { email: isolate(email) }));
      setOpen(false);
      form.reset();
    },
  });
  const { email: emailError, jobTitle: jobTitleError } = form.formState.errors;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) invite.reset();
      }}
    >
      <DialogTrigger asChild>
        <Button disabled={disabled}>
          <UserPlus aria-hidden />
          {t("companySettings.team.invite")}
        </Button>
      </DialogTrigger>
      <DialogContent closeLabel={t("shared.close")}>
        <DialogHeader>
          <DialogTitle>{t("companySettings.team.inviteTitle")}</DialogTitle>
          <DialogDescription>{t("companySettings.team.inviteHint")}</DialogDescription>
        </DialogHeader>
        <form
          noValidate
          className="grid gap-4"
          onSubmit={form.handleSubmit((values) => invite.mutate(values))}
        >
          <FormField
            label={t("companySettings.team.inviteEmail")}
            error={emailError && t(emailError.message!)}
          >
            {({ id, describedBy, isInvalid }) => (
              <Input
                id={id}
                type="email"
                dir="ltr"
                autoComplete="off"
                aria-describedby={describedBy}
                aria-invalid={isInvalid || undefined}
                {...form.register("email", { onChange: () => form.clearErrors("email") })}
              />
            )}
          </FormField>
          <FormField
            label={t("clientProfile.people.jobTitle")}
            help={t("clientProfile.people.jobTitleHint")}
            error={jobTitleError && t(jobTitleError.message!)}
          >
            {({ id, describedBy, placeholder, isInvalid }) => (
              <Input
                id={id}
                dir="auto"
                autoComplete="off"
                placeholder={placeholder}
                aria-describedby={describedBy}
                aria-invalid={isInvalid || undefined}
                {...form.register("jobTitle", { onChange: () => form.clearErrors("jobTitle") })}
              />
            )}
          </FormField>
          {invite.isError && (
            <p role="alert" className="text-[13px] text-danger">
              {errorMessage(invite.error, t, { 409: "companySettings.team.cantInvite" })}
            </p>
          )}
          <DialogFooter>
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>
              {t("shared.cancel")}
            </Button>
            <Button type="submit" disabled={invite.isPending} aria-busy={invite.isPending}>
              {t("companySettings.team.send")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
