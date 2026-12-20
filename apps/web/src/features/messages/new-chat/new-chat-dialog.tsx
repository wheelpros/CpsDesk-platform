import type { MessageSearchHit } from "@cpsdesk/contracts";
import { LoadFailure } from "@/shared/ui/load-failure";
import { useStartChat } from "../counterpart/use-start-chat";
import { useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/shared/ui/dialog";

import { contactsQuery } from "../messages-queries";
import { ContactPicker } from "./contact-picker";

/** A button that opens a searchable list of everyone the viewer may message. */
export function NewChatDialog({
  onOpen,
  onOpenHit,
}: {
  onOpen: (chatId: string) => void;
  onOpenHit: (hit: MessageSearchHit) => void;
}) {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const contacts = useQuery({ ...contactsQuery, enabled: isOpen });
  const start = useStartChat(go);
  function go(chatId: string) {
    setIsOpen(false);
    onOpen(chatId);
  }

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
        {contacts.isError ? (
          <LoadFailure error={contacts.error} />
        ) : (
          <ContactPicker
            onHit={(hit) => {
              setIsOpen(false);
              onOpenHit(hit);
            }}
            contacts={contacts.data?.items}
            busy={start.isPending}
            onPick={start.mutate}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
