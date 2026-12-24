import type { EditAnnouncement } from "@cpsdesk/contracts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { errorMessage } from "@/shared/lib/error-message";
import type { ImageChange } from "@/shared/ui/image-picker";
import { toast } from "@/shared/ui/sonner";
import { ANNOUNCEMENTS, announcementsApi } from "../../announcements-api";
import { trimmedMessage, type AnnouncementMessage } from "../../compose/announcement-draft";

export interface AnnouncementEdit extends Pick<EditAnnouncement, "version" | "recipients"> {
  message: AnnouncementMessage;
  picture: ImageChange;
}

async function savePicture(id: string, change: ImageChange): Promise<void> {
  if (!change) return;
  await ("file" in change
    ? announcementsApi.replaceImage(id, change.file)
    : announcementsApi.removeImage(id));
}

const FAILURES = {
  400: "announcements.sent.edit.unavailable",
  404: "announcements.detail.gone",
  409: "announcements.sent.edit.changed",
};

/** Saves the text and people, then the picture. A picture that fails leaves the rest saved, and says so. */
export function useEditAnnouncement(id: string, onSaved: () => void) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ message, picture, version, recipients }: AnnouncementEdit) => {
      await announcementsApi.edit(id, { ...trimmedMessage(message), version, recipients });
      return savePicture(id, picture).then(
        () => true,
        () => false,
      );
    },
    onSuccess: (pictured) => {
      if (pictured) toast.success(t("announcements.sent.edit.done"));
      else toast.error(t("announcements.sent.edit.imageFailed"));
      onSaved();
    },
    onError: (error) => toast.error(errorMessage(error, t, FAILURES)),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ANNOUNCEMENTS }),
  });
}
