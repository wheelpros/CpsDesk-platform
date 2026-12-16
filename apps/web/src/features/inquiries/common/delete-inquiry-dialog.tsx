import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { errorMessage } from "@/shared/lib/error-message";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { FormAlert } from "@/shared/ui/form-alert";
import { toast } from "@/shared/ui/sonner";
import { inquiriesApi } from "../inquiries-api";
import { INQUIRIES } from "../inquiries-queries";

interface DeleteInquiryDialogProps {
  inquiry: { id: string; title: string; leadCount: number };
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDeleted?: () => void;
}

/** Permanent, with every lead it brought in, so it's typed out. Clients made from them stay. */
export function DeleteInquiryDialog({
  inquiry,
  open,
  onOpenChange,
  onDeleted,
}: DeleteInquiryDialogProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const removal = useMutation({
    mutationFn: () => inquiriesApi.delete(inquiry.id),
    onSuccess: async () => {
      toast.warning(t("inquiries.delete.done", { name: isolate(inquiry.title) }));
      onOpenChange(false);
      onDeleted?.();
      await queryClient.invalidateQueries({ queryKey: INQUIRIES });
    },
  });
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) removal.reset();
        onOpenChange(next);
      }}
      title={t("inquiries.delete.title")}
      description={t("inquiries.delete.body", {
        name: isolate(inquiry.title),
        count: inquiry.leadCount,
      })}
      confirmLabel={t("inquiries.delete.action")}
      cancelLabel={t("shared.cancel")}
      word="DELETE"
      wordLabel={t("shared.typeToConfirm", { word: "DELETE" })}
      pending={removal.isPending}
      onConfirm={() => removal.mutate()}
    >
      {removal.isError && (
        <FormAlert variant="inline">
          {errorMessage(removal.error, t, {}, "inquiries.delete.failed")}
        </FormAlert>
      )}
    </ConfirmDialog>
  );
}
