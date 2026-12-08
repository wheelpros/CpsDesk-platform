import type { ChatContact, OpenChat } from "@cpsdesk/contracts";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { errorMessage } from "@/shared/lib/error-message";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/shared/ui/dialog";
import { messagesApi } from "../messages-api";
import { contactsQuery } from "../messages-queries";
import { ContactList } from "./contact-list";

function requestFor(contact: ChatContact): OpenChat {
  return contact.clientId
    ? { kind: "client", clientId: contact.clientId }
    : { kind: "person", userId: contact.userId! };
}

/** A button that opens a searchable list of everyone the viewer may message. */
export function NewChatDialog({ onOpen }: { onOpen: (chatId: string) => void }) {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const contacts = useQuery({ ...contactsQuery, enabled: isOpen });
  const start = useMutation({
    mutationFn: (contact: ChatContact) => messagesApi.open(requestFor(contact)),
    onSuccess: (chat) => go(chat.id),
    onError: (error) => toast.error(errorMessage(error, t, {}, "messages.errors.openFailed")),
  });

  function go(chatId: string) {
    setIsOpen(false);
    onOpen(chatId);
  }

  const pick = (contact: ChatContact) =>
    contact.chatId ? go(contact.chatId) : start.mutate(contact);

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button title={t("messages.newChat")}>
          <Plus aria-hidden />
          <span className="max-tablet:sr-only">{t("messages.newChat")}</span>
        </Button>
      </DialogTrigger>
      <DialogContent
        closeLabel={t("shared.close")}
        aria-describedby={undefined}
        className="gap-3 p-0 pt-5.5"
      >
        <DialogHeader className="px-5.5">
          <DialogTitle>{t("messages.newChatLabel")}</DialogTitle>
        </DialogHeader>
        <ContactList contacts={contacts.data?.items} busy={start.isPending} onPick={pick} />
      </DialogContent>
    </Dialog>
  );
}
