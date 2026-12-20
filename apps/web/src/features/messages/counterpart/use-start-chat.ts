import type { ChatContact } from "@cpsdesk/contracts";
import { useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { errorMessage } from "@/shared/lib/error-message";
import { messagesApi } from "../messages-api";

export function useStartChat(onOpen: (id: string) => void) {
  const { t } = useTranslation();
  return useMutation({
    mutationFn: async ({ chatId, userId, clientId }: ChatContact) => {
      if (chatId) return chatId;
      if (!userId) throw new Error("Missing chat recipient");
      const chat = await messagesApi.open(
        clientId ? { kind: "client", clientId, memberId: userId } : { kind: "person", userId },
      );
      return chat.id;
    },
    onSuccess: onOpen,
    onError: (error) => toast.error(errorMessage(error, t, {}, "messages.errors.openFailed")),
  });
}
