import type { ChatSummary } from "@cpsdesk/contracts";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { LoadFailure } from "@/shared/ui/load-failure";
import { LoadingRows } from "@/shared/ui/loading-rows";
import { CounterpartAvatar } from "../counterpart/counterpart-avatar";
import { RoleTag } from "../counterpart/role-tag";
import { useStartChat } from "../counterpart/use-start-chat";
import { contactsQuery } from "../messages-queries";
import { ChatRow } from "./chat-row";
import { ChatRows } from "./chat-rows";

interface Props {
  chats: ChatSummary[];
  selectedId: string | undefined;
  onOpen: (id: string) => void;
}

export function ContactList({ chats, selectedId, onOpen }: Props) {
  const { t } = useTranslation();
  const contacts = useQuery(contactsQuery);
  const start = useStartChat(onOpen);
  if (contacts.isPending) return <LoadingRows rows={2} />;
  if (contacts.isError) return <LoadFailure error={contacts.error} />;
  const current = contacts.data.items;
  const earlier = chats.filter((chat) => chat.readOnly);
  const title = "px-4 py-2 text-xs font-bold text-ink-muted";
  return (
    <>
      <h2 className={title}>{t("messages.contacts.agency")}</h2>
      {!current.length && (
        <p className="px-4 py-5 text-sm text-ink-muted">{t("messages.noContacts")}</p>
      )}
      <ul>
        {current.map((contact) => {
          const chat = chats.find(
            (row) => !row.readOnly && row.counterpart.userId === contact.userId,
          );
          return (
            <li key={contact.userId}>
              {chat ? (
                <ChatRow chat={chat} selected={selectedId === chat.id} onOpen={onOpen} />
              ) : (
                <button
                  type="button"
                  onClick={() => start.mutate(contact)}
                  disabled={start.isPending}
                  aria-current={selectedId === contact.chatId || undefined}
                  className="flex w-full items-center gap-3 border-s-3 border-transparent px-3 py-3 text-start hover:bg-nav-hover focus-visible:ring-2 focus-visible:ring-focus aria-current:border-brand aria-current:bg-brand-tint"
                >
                  <CounterpartAvatar counterpart={contact} size="md" />
                  <span className="grid min-w-0 flex-1 justify-items-start gap-1">
                    <bdi className="max-w-full truncate font-bold">{contact.name}</bdi>
                    <RoleTag person={contact} />
                  </span>
                  <span className="max-w-24 rounded-full bg-brand px-2.5 py-1 text-center text-xs font-bold text-brand-ink">
                    {t("messages.contacts.start")}
                  </span>
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {earlier.length > 0 && (
        <section className="mt-3 border-t border-line pt-2">
          <h2 className={title}>{t("messages.contacts.earlier")}</h2>
          <ChatRows chats={earlier} selectedId={selectedId} filtered={false} onOpen={onOpen} />
        </section>
      )}
    </>
  );
}
