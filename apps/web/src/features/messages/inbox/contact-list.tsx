import type { ChatContact } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/shared/ui/command";
import { LoadingRows } from "@/shared/ui/loading-rows";
import { CounterpartAvatar } from "../counterpart/counterpart-avatar";

interface ContactListProps {
  /** Undefined while they load. */
  contacts: ChatContact[] | undefined;
  busy: boolean;
  onPick: (contact: ChatContact) => void;
}

const keyOf = (contact: ChatContact) => contact.clientId ?? contact.userId!;

/** Matches on the name and role only, never on the ids cmdk keeps as values. */
const byWords = (_value: string, search: string, keywords: string[] = []) =>
  keywords.join(" ").toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()) ? 1 : 0;

/** Everyone the viewer may message, chats they already have first, with a search box. */
export function ContactList({ contacts, busy, onPick }: ContactListProps) {
  const { t } = useTranslation();
  const all = contacts ?? [];
  const groups = [
    { key: "existing", items: all.filter((contact) => contact.chatId) },
    { key: "others", items: all.filter((contact) => !contact.chatId) },
  ] as const;

  return (
    <Command filter={byWords} className="border-t border-line">
      <CommandInput
        placeholder={t("messages.searchPeople")}
        aria-label={t("messages.searchPeople")}
        disabled={busy}
      />
      <CommandList className="max-h-[min(24rem,60dvh)] px-1.5 pb-2">
        {contacts === undefined ? (
          <LoadingRows rows={4} />
        ) : (
          <CommandEmpty>{t("messages.noContacts")}</CommandEmpty>
        )}
        {groups.map(
          ({ key, items }) =>
            items.length > 0 && (
              <CommandGroup key={key} heading={t(`messages.contacts.${key}`)}>
                {items.map((contact) => {
                  const role = t(`messages.roles.${contact.role}`);
                  return (
                    <CommandItem
                      key={keyOf(contact)}
                      value={keyOf(contact)}
                      keywords={[contact.name, role]}
                      disabled={busy}
                      onSelect={() => onPick(contact)}
                      className="gap-3"
                    >
                      <CounterpartAvatar counterpart={contact} />
                      <span className="min-w-0 flex-1 truncate font-bold">
                        <bdi>{contact.name}</bdi>
                      </span>
                      <span className="shrink-0 text-xs text-ink-muted">{role}</span>
                    </CommandItem>
                  );
                })}
              </CommandGroup>
            ),
        )}
      </CommandList>
    </Command>
  );
}
