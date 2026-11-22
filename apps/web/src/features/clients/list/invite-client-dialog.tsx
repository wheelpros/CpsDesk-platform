import { zodResolver } from "@hookform/resolvers/zod";
import { isolate } from "@/shared/lib/bidi";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { UserPlus } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { z } from "zod";
import { COMPANY_NAME_MAX_LENGTH } from "@cpsdesk/contracts";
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
import { clientsApi } from "../clients-api";
import { CLIENTS } from "../clients-queries";

const inviteForm = z.object({
  company: z
    .string()
    .trim()
    .min(1, "clients.invite.companyRequired")
    .max(COMPANY_NAME_MAX_LENGTH, "clients.invite.tooLong"),
  ownerName: z
    .string()
    .trim()
    .min(1, "clients.invite.nameRequired")
    .max(150, "clients.invite.tooLong"),
  ownerEmail: emailField,
});
type InviteForm = z.infer<typeof inviteForm>;

/** Staff bringing in a client without a sign-up: the owner gets an email to choose a password. */
export function InviteClientDialog() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const form = useForm<InviteForm>({
    resolver: zodResolver(inviteForm),
    mode: "onBlur",
    reValidateMode: "onBlur",
    defaultValues: { company: "", ownerName: "", ownerEmail: "" },
  });
  const invite = useMutation({
    mutationFn: clientsApi.invite,
    onSuccess: async ({ id }, input) => {
      toast.success(t("clients.invite.sent", { email: isolate(input.ownerEmail) }));
      setOpen(false);
      form.reset();
      // Open the new client first; the list refreshes behind it.
      await navigate({ to: "/clients/$id", params: { id } });
      void queryClient.invalidateQueries({ queryKey: CLIENTS });
    },
  });
  const { errors } = form.formState;
  const errorOf = (name: keyof InviteForm) => errors[name] && t(errors[name].message!);
  const field = (name: keyof InviteForm) =>
    form.register(name, { onChange: () => form.clearErrors(name) });

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) invite.reset();
      }}
    >
      <DialogTrigger asChild>
        <Button>
          <UserPlus aria-hidden />
          {t("clients.invite.open")}
        </Button>
      </DialogTrigger>
      <DialogContent closeLabel={t("shared.close")}>
        <DialogHeader>
          <DialogTitle>{t("clients.invite.title")}</DialogTitle>
          <DialogDescription>{t("clients.invite.description")}</DialogDescription>
        </DialogHeader>
        <form
          noValidate
          className="grid gap-4"
          onSubmit={form.handleSubmit((values) => invite.mutate(values))}
        >
          <FormField label={t("clients.invite.company")} error={errorOf("company")}>
            {({ id, describedBy, isInvalid }) => (
              <Input
                id={id}
                dir="auto"
                autoComplete="organization"
                aria-describedby={describedBy}
                aria-invalid={isInvalid || undefined}
                {...field("company")}
              />
            )}
          </FormField>
          <FormField label={t("clients.invite.ownerName")} error={errorOf("ownerName")}>
            {({ id, describedBy, isInvalid }) => (
              <Input
                id={id}
                dir="auto"
                autoComplete="name"
                aria-describedby={describedBy}
                aria-invalid={isInvalid || undefined}
                {...field("ownerName")}
              />
            )}
          </FormField>
          <FormField
            label={t("clients.invite.ownerEmail")}
            error={errorOf("ownerEmail")}
            hint={t("clients.invite.emailHint")}
          >
            {({ id, describedBy, isInvalid }) => (
              <Input
                id={id}
                type="email"
                dir="ltr"
                autoComplete="email"
                aria-describedby={describedBy}
                aria-invalid={isInvalid || undefined}
                {...field("ownerEmail")}
              />
            )}
          </FormField>
          {invite.isError && (
            <p role="alert" className="text-[13px] text-danger">
              {errorMessage(invite.error, t, { 409: "clients.invite.emailTaken" })}
            </p>
          )}
          <DialogFooter>
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>
              {t("shared.cancel")}
            </Button>
            <Button type="submit" disabled={invite.isPending} aria-busy={invite.isPending}>
              {t("clients.invite.send")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
