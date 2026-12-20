import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { errorMessage } from "@/shared/lib/error-message";
import { messagesApi } from "../messages-api";

/** Opens the viewer's chat with a client on the Messages page, starting it if need be. */
export function useOpenClientChat(clientId: string, memberId: string, chatId: string | null) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const open = useMutation({
    mutationFn: async () =>
      chatId ?? (await messagesApi.open({ kind: "client", clientId, memberId })).id,
    onSuccess: (id) => void navigate({ to: "/messages", search: { chat: id } }),
    onError: (error) => toast.error(errorMessage(error, t, {}, "messages.errors.openFailed")),
  });
  return { open: () => open.mutate(), pending: open.isPending };
}
