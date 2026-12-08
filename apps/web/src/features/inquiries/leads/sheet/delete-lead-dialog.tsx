import type { LeadDetail } from "@cpsdesk/contracts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { shellCountsQuery } from "@/app/shell/shell-queries";
import { isolate } from "@/shared/lib/bidi";
import { errorMessage } from "@/shared/lib/error-message";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { toast } from "@/shared/ui/sonner";
import { inquiriesApi } from "../../inquiries-api";
import { INQUIRIES } from "../../inquiries-queries";

interface DeleteLeadDialogProps {
  lead: LeadDetail;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDeleted: () => void;
}

/** Permanent, with its answers and notes, so it's typed out. A client made from it stays. */
export function DeleteLeadDialog({ lead, open, onOpenChange, onDeleted }: DeleteLeadDialogProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const removal = useMutation({
    mutationFn: () => inquiriesApi.deleteLead(lead.id),
    onSuccess: async () => {
      toast.warning(t("inquiries.lead.deleted", { name: isolate(lead.name) }));
      onOpenChange(false);
      onDeleted();
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: INQUIRIES }),
        queryClient.invalidateQueries({ queryKey: shellCountsQuery.queryKey }),
      ]);
    },
  });
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) removal.reset();
        onOpenChange(next);
      }}
      title={t("inquiries.lead.deleteTitle")}
      description={t("inquiries.lead.deleteBody", { name: isolate(lead.name) })}
      confirmLabel={t("inquiries.lead.delete")}
      cancelLabel={t("shared.cancel")}
      word="DELETE"
      wordLabel={t("shared.typeToConfirm", { word: "DELETE" })}
      pending={removal.isPending}
      onConfirm={() => removal.mutate()}
    >
      {removal.isError && (
        <p role="alert" className="text-[13px] text-danger">
          {errorMessage(removal.error, t, {}, "inquiries.lead.deleteFailed")}
        </p>
      )}
    </ConfirmDialog>
  );
}
