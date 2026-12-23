import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { LoadFailure } from "@/shared/ui/load-failure";
import { LoadingRows } from "@/shared/ui/loading-rows";
import { SheetDialog } from "@/shared/ui/sheet-dialog";
import { managedAnnouncementQuery } from "../../announcements-api";
import { EDIT_FORM_ID, EditAnnouncementForm } from "./edit-announcement-form";
import { useEditAnnouncement } from "./use-edit-announcement";

interface EditAnnouncementDialogProps {
  id: string;
  onClose: () => void;
}

/** Changes what a sent announcement says and who has it. It opens on a fresh copy, never a cached one. */
export function EditAnnouncementDialog({ id, onClose }: EditAnnouncementDialogProps) {
  const { t } = useTranslation();
  const announcement = useQuery(managedAnnouncementQuery(id));
  const saving = useEditAnnouncement(id, onClose);
  const isReady = Boolean(announcement.data) && announcement.isFetchedAfterMount;
  return (
    <SheetDialog
      title={t("announcements.sent.edit.title")}
      description={t("announcements.sent.noRecall")}
      onClose={onClose}
      narrow
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t("shared.cancel")}
          </Button>
          <Button
            type="submit"
            form={EDIT_FORM_ID}
            disabled={!isReady || saving.isPending}
            aria-busy={saving.isPending}
          >
            {t("announcements.sent.edit.submit")}
          </Button>
        </>
      }
    >
      {announcement.data && isReady ? (
        <EditAnnouncementForm announcement={announcement.data} onSave={saving.mutate} />
      ) : announcement.isError ? (
        <LoadFailure error={announcement.error} />
      ) : (
        <LoadingRows rows={5} />
      )}
    </SheetDialog>
  );
}
