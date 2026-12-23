import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { errorMessage } from "@/shared/lib/error-message";
import type { ImageChange } from "@/shared/ui/image-picker";
import { toast } from "@/shared/ui/sonner";
import { ANNOUNCEMENTS, announcementsApi } from "../announcements-api";
import { trimmedMessage, type AnnouncementMessage } from "../compose/announcement-draft";

interface Edit {
  message: AnnouncementMessage;
  picture: ImageChange;
}

async function savePicture(id: string, change: ImageChange): Promise<void> {
  if (!change) return;
  await ("file" in change
    ? announcementsApi.replaceImage(id, change.file)
    : announcementsApi.removeImage(id));
}

/** Saves the text, then the picture. A picture that fails leaves the text saved, and says so. */
export function useEditAnnouncement(id: string, onSaved: () => void) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ message, picture }: Edit) => {
      await announcementsApi.edit(id, trimmedMessage(message));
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
    onError: (error) => toast.error(errorMessage(error, t, { 404: "announcements.detail.gone" })),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ANNOUNCEMENTS }),
  });
}
