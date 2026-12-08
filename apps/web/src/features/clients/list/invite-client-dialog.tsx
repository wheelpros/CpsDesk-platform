import { zodResolver } from "@hookform/resolvers/zod";
import { isolate } from "@/shared/lib/bidi";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { UserPlus } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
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
import { toast } from "@/shared/ui/sonner";
import { clientsApi } from "../clients-api";
import { CLIENTS } from "../clients-queries";
import {
  InviteClientFields,
  inviteClientForm,
  type InviteClientForm,
} from "./invite-client-fields";

/** Staff bringing in a client without a sign-up: the owner gets an email to choose a password. */
export function InviteClientDialog() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const form = useForm<InviteClientForm>({
    resolver: zodResolver(inviteClientForm),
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
          <InviteClientFields form={form} />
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
