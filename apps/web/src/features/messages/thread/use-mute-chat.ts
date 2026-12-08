import type { MuteDuration } from "@cpsdesk/contracts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { errorMessage } from "@/shared/lib/error-message";
import { messagesApi } from "../messages-api";
import { refreshInbox, threadQuery } from "../messages-queries";

/** Mutes the chat for this person, or turns its notifications back on. */
export function useMuteChat(chatId: string) {
  const queryClient = useQueryClient();
  const { t } = useTranslation();
  return useMutation({
    mutationFn: (duration: MuteDuration) => messagesApi.mute(chatId, { duration }),
    onSuccess: async (_chat, duration) => {
      toast.success(t(duration === "off" ? "messages.mute.offDone" : "messages.mute.done"));
      await Promise.all([
        refreshInbox(queryClient),
        queryClient.invalidateQueries({ queryKey: threadQuery(chatId).queryKey }),
      ]);
    },
    onError: (error) => toast.error(errorMessage(error, t, {}, "messages.mute.failed")),
  });
}
