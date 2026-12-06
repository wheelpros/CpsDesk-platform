import type { ChatContact, LinkOption } from "@cpsdesk/contracts";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { useSignedInUser } from "@/features/auth/use-session";
import { errorMessage } from "@/shared/lib/error-message";
import { messagesApi } from "../messages-api";
import { contactsQuery } from "../messages-queries";

/**
 * The company owner's account manager, and a way to open their chat with a
 * portal item ready on the first message. No manager, or not the owner: nothing.
 */
export function useAskManager(link: LinkOption) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const user = useSignedInUser();
  const isOwner = user.kind === "client" && user.ownsCompany;
  const contacts = useQuery({ ...contactsQuery, enabled: isOwner });
  const manager = contacts.data?.items.find(
    (contact): contact is ChatContact & { userId: string } =>
      contact.role === "account_manager" && contact.userId !== null,
  );

  const open = useMutation({
    mutationFn: async (contact: ChatContact & { userId: string }) =>
      contact.chatId ?? (await messagesApi.open({ kind: "person", userId: contact.userId })).id,
    onSuccess: (chatId) => void navigate({ to: "/messages", search: { chat: chatId, link } }),
    onError: (error) => toast.error(errorMessage(error, t, {}, "messages.errors.openFailed")),
  });

  return {
    available: isOwner && manager !== undefined,
    pending: open.isPending,
    ask: () => manager && open.mutate(manager),
  };
}
