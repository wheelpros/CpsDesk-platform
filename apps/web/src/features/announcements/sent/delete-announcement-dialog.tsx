import type { ManagedAnnouncement } from "@cpsdesk/contracts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { errorMessage } from "@/shared/lib/error-message";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { toast } from "@/shared/ui/sonner";
import { ANNOUNCEMENTS, announcementsApi } from "../announcements-api";

interface DeleteAnnouncementDialogProps {
  announcement: Pick<ManagedAnnouncement, "id" | "title">;
  onClose: () => void;
  /** Once it is gone, where that means more than closing this. */
  onDeleted?: () => void;
}

/** Permanent, and it leaves everyone's notifications, so it's typed out. */
export function DeleteAnnouncementDialog({
  announcement,
  onClose,
  onDeleted = onClose,
}: DeleteAnnouncementDialogProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const title = isolate(announcement.title);
  const removal = useMutation({
    mutationFn: () => announcementsApi.delete(announcement.id),
    onSuccess: () => {
      toast.warning(t("announcements.sent.delete.done", { title }));
      onDeleted();
    },
    onError: (error) =>
      toast.error(
        errorMessage(error, t, { 404: "announcements.detail.gone" }, "errors.saveFailed"),
      ),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ANNOUNCEMENTS }),
  });
  return (
    <ConfirmDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={t("announcements.sent.delete.title")}
      description={t("announcements.sent.delete.body", { title })}
      confirmLabel={t("announcements.sent.delete.submit")}
      cancelLabel={t("shared.cancel")}
      word="DELETE"
      wordLabel={t("shared.typeToConfirm", { word: "DELETE" })}
      pending={removal.isPending}
      onConfirm={() => removal.mutate()}
    >
      <p className="text-[13px] text-ink-muted">{t("announcements.sent.noRecall")}</p>
    </ConfirmDialog>
  );
}
