import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { errorMessage } from "@/shared/lib/error-message";
import { toast } from "@/shared/ui/sonner";
import { ANNOUNCEMENTS, announcementsApi } from "../announcements-api";
import { toRequest, type AnnouncementDraft } from "./announcement-draft";

/**
 * Sends the announcement, then adds its picture. A picture that fails
 * leaves the announcement sent, and says so.
 */
export function useSendAnnouncement(onSent: () => void) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (draft: AnnouncementDraft) => {
      const sent = await announcementsApi.send(toRequest(draft));
      const pictured = draft.image
        ? await announcementsApi.attachImage(sent.id, draft.image).then(
            () => true,
            () => false,
          )
        : true;
      return { ...sent, pictured };
    },
    onSuccess: ({ recipients, pictured }) => {
      toast.success(t("announcements.compose.sent", { count: recipients }));
      if (!pictured) toast.error(t("announcements.compose.imageFailed"));
      void queryClient.invalidateQueries({ queryKey: [...ANNOUNCEMENTS, "sent"] });
      onSent();
    },
    onError: (error) => toast.error(errorMessage(error, t, {}, "announcements.compose.failed")),
  });
}
