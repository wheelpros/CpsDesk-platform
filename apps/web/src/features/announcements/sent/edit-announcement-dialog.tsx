import type { ManagedAnnouncement } from "@cpsdesk/contracts";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import type { ImageChange } from "@/shared/ui/image-picker";
import {
  messageErrors,
  type AnnouncementMessage,
  type DraftErrors,
} from "../compose/announcement-draft";
import { MessageFields } from "../compose/message-fields";
import { useEditAnnouncement } from "./use-edit-announcement";

interface EditAnnouncementDialogProps {
  announcement: ManagedAnnouncement;
  onClose: () => void;
}

/** Corrects what it says. Who received it is fixed, and nobody is alerted again. */
export function EditAnnouncementDialog({ announcement, onClose }: EditAnnouncementDialogProps) {
  const { t } = useTranslation();
  const [message, setMessage] = useState<AnnouncementMessage>({
    title: announcement.title,
    body: announcement.body,
    eventDate: announcement.eventDate,
  });
  const [picture, setPicture] = useState<ImageChange>(null);
  const [errors, setErrors] = useState<DraftErrors>({});
  const saving = useEditAnnouncement(announcement.id, onClose);

  const save = () => {
    const found = messageErrors(message);
    setErrors(found);
    if (Object.keys(found).length === 0) saving.mutate({ message, picture });
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent closeLabel={t("shared.close")} className="max-w-140">
        <DialogHeader>
          <DialogTitle>{t("announcements.sent.edit.title")}</DialogTitle>
          <DialogDescription>
            {t("announcements.sent.edit.body")} {t("announcements.sent.noRecall")}
          </DialogDescription>
        </DialogHeader>
        <MessageFields
          message={message}
          onChange={(change) => setMessage((current) => ({ ...current, ...change }))}
          errors={errors}
          picture={{
            currentUrl: announcement.imageUrl,
            change: picture,
            onChange: setPicture,
          }}
        />
        <DialogFooter>
          <Button variant="secondary" onClick={onClose}>
            {t("shared.cancel")}
          </Button>
          <Button disabled={saving.isPending} onClick={save}>
            {t("announcements.sent.edit.submit")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
