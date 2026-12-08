import type { LeadDetail } from "@cpsdesk/contracts";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import {
  InviteClientFields,
  inviteClientForm,
  type InviteClientForm,
} from "@/features/clients/list/invite-client-fields";
import { CLIENTS } from "@/features/clients/clients-queries";
import { isolate } from "@/shared/lib/bidi";
import { errorMessage } from "@/shared/lib/error-message";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { toast } from "@/shared/ui/sonner";
import { inquiriesApi } from "../../inquiries-api";
import { useLeadUpdate } from "./use-lead-update";

interface MakeClientDialogProps {
  lead: LeadDetail;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** The Clients page's invitation, filled from the lead; the lead is then tied to the new client. */
export function MakeClientDialog({ lead, open, onOpenChange }: MakeClientDialogProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const updated = useLeadUpdate();
  const form = useForm<InviteClientForm>({
    resolver: zodResolver(inviteClientForm),
    mode: "onBlur",
    reValidateMode: "onBlur",
    values: { company: "", ownerName: lead.name, ownerEmail: lead.email ?? "" },
  });
  const invite = useMutation({
    mutationFn: (input: InviteClientForm) => inquiriesApi.makeClient(lead.id, input),
    onSuccess: async (next, input) => {
      toast.success(t("clients.invite.sent", { email: isolate(input.ownerEmail) }));
      onOpenChange(false);
      await Promise.all([updated(next), queryClient.invalidateQueries({ queryKey: CLIENTS })]);
    },
  });

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) invite.reset();
      }}
    >
      <DialogContent closeLabel={t("shared.close")}>
        <DialogHeader>
          <DialogTitle>{t("inquiries.makeClient.title")}</DialogTitle>
          <DialogDescription>
            {t("inquiries.makeClient.description", { name: isolate(lead.name) })}
          </DialogDescription>
        </DialogHeader>
        <form
          noValidate
          className="grid gap-4"
          onSubmit={form.handleSubmit((values) => invite.mutate(values))}
        >
          <InviteClientFields form={form} />
          {!lead.email && (
            <p className="text-[13px] text-ink-muted">{t("inquiries.makeClient.noEmail")}</p>
          )}
          {invite.isError && (
            <p role="alert" className="text-[13px] text-danger">
              {errorMessage(invite.error, t, { 409: "clients.invite.emailTaken" })}
            </p>
          )}
          <DialogFooter>
            <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>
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
