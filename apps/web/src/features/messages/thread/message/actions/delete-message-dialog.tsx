import type { Message } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";

interface DeleteMessageDialogProps {
  message: Message | null;
  pending: boolean;
  onConfirm: (message: Message) => void;
  onClose: () => void;
}

/** Asks before a message is deleted for both sides. */
export function DeleteMessageDialog({
  message,
  pending,
  onConfirm,
  onClose,
}: DeleteMessageDialogProps) {
  const { t } = useTranslation();
  return (
    <ConfirmDialog
      open={message !== null}
      onOpenChange={(open) => !open && onClose()}
      title={t("messages.deleteDialog.title")}
      description={t("messages.deleteDialog.body")}
      confirmLabel={t("messages.delete")}
      cancelLabel={t("messages.cancel")}
      pending={pending}
      onConfirm={() => message && onConfirm(message)}
    />
  );
}
