import type { ChatContact, OpenChat } from "@cpsdesk/contracts";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { errorMessage } from "@/shared/lib/error-message";
import { Combobox, type ComboboxOption } from "@/shared/ui/combobox";
import { messagesApi } from "../messages-api";
import { contactsQuery } from "../messages-queries";

const valueOf = (contact: ChatContact) => contact.clientId ?? contact.userId!;

function requestFor(contact: ChatContact): OpenChat {
  return contact.clientId
    ? { kind: "client", clientId: contact.clientId }
    : { kind: "person", userId: contact.userId! };
}

/** Starts a chat, or goes back to one, with anyone the viewer may message. */
export function NewChatPicker({ onOpen }: { onOpen: (chatId: string) => void }) {
  const { t } = useTranslation();
  const [wanted, setWanted] = useState(false);
  const contacts = useQuery({ ...contactsQuery, enabled: wanted });
  const open = useMutation({
    mutationFn: (contact: ChatContact) => messagesApi.open(requestFor(contact)),
    onSuccess: (chat) => onOpen(chat.id),
    onError: (error) => toast.error(errorMessage(error, t, {}, "messages.errors.openFailed")),
  });

  const items = contacts.data?.items ?? [];
  const options: ComboboxOption[] = items.map((contact) => ({
    value: valueOf(contact),
    label: contact.name,
    hint: t(`messages.roles.${contact.role}`),
  }));

  function pick(option: ComboboxOption) {
    const contact = items.find((item) => valueOf(item) === option.value);
    if (!contact) return;
    if (contact.chatId) onOpen(contact.chatId);
    else open.mutate(contact);
  }

  return (
    <Combobox
      options={options}
      placeholder={t("messages.newChat")}
      label={t("messages.newChatLabel")}
      searchPlaceholder={t("messages.searchPeople")}
      emptyText={contacts.isPending ? t("loading") : t("messages.noContacts")}
      onOpenChange={(next) => next && setWanted(true)}
      onSelect={pick}
      disabled={open.isPending}
      className="w-full tablet:w-56"
    />
  );
}
