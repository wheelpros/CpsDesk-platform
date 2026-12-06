import type { Message } from "@cpsdesk/contracts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { errorMessage } from "@/shared/lib/error-message";
import { withMessage } from "../../../live/thread-cache";
import { messagesApi } from "../../../messages-api";
import { refreshInbox, threadQuery } from "../../../messages-queries";

/** 409: the five minutes for changing it are over. 404: it isn't yours, or is gone. */
const CHANGE_ERRORS = { 404: "messages.errors.notFound", 409: "messages.errors.tooLate" };

/** Editing and deleting your own message while it is young. */
export function useChangeMessage(chatId: string) {
  const queryClient = useQueryClient();
  const { t } = useTranslation();

  const applied = (message: Message) => {
    queryClient.setQueryData(
      threadQuery(chatId).queryKey,
      (data) => data && withMessage(data, message),
    );
    void refreshInbox(queryClient);
  };
  const failed = (error: unknown) => toast.error(errorMessage(error, t, CHANGE_ERRORS));

  const edit = useMutation({
    mutationFn: ({ message, body }: { message: Message; body: string }) =>
      messagesApi.edit(chatId, message.id, { body }),
    onSuccess: (message) => {
      applied(message);
      toast.success(t("messages.edited"));
    },
    onError: failed,
  });

  const remove = useMutation({
    mutationFn: (message: Message) => messagesApi.remove(chatId, message.id),
    onSuccess: (message) => {
      applied(message);
      toast.warning(t("messages.deletedToast"));
    },
    onError: failed,
  });

  return { edit, remove };
}
