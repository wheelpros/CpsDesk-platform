import {
  MESSAGE_SEARCH_MIN_LENGTH,
  MESSAGE_SEARCH_MAX_LENGTH,
  type ChatContact,
  type MessageSearchHit,
} from "@cpsdesk/contracts";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useDebouncedValue } from "@/shared/hooks/use-debounced-value";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/shared/ui/command";
import { LoadingRows } from "@/shared/ui/loading-rows";
import { LoadFailure } from "@/shared/ui/load-failure";
import { CounterpartAvatar } from "../counterpart/counterpart-avatar";
import { CompanyLine } from "../counterpart/company-line";
import { RoleTag, roleOf } from "../counterpart/role-tag";
import { messageSearchQuery } from "../messages-queries";
import { groupsFor } from "./contact-groups";

interface Props {
  contacts: ChatContact[] | undefined;
  busy: boolean;
  onPick: (contact: ChatContact) => void;
  onHit: (hit: MessageSearchHit) => void;
}

export function ContactPicker({ contacts, busy, onPick, onHit }: Props) {
  const { t } = useTranslation();
  const [query, setQuery] = useState("");
  const words = query.trim();
  const settled = useDebouncedValue(words);
  const searching = words.length >= MESSAGE_SEARCH_MIN_LENGTH;
  const hits = useQuery({
    ...messageSearchQuery(settled),
    enabled: searching && settled === words,
  });
  const groups = groupsFor(contacts ?? [], words, (person) =>
    t(`messages.roles.${roleOf(person)}`),
  );
  const waiting = searching && (words !== settled || hits.isPending);
  const loading = !contacts || waiting;
  const failed = !loading && searching && hits.isError;
  const matches = searching && !waiting ? hits.data?.items : undefined;
  return (
    <Command
      label={t("messages.searchPeople")}
      shouldFilter={false}
      className="border-t border-line"
    >
      <CommandInput
        value={query}
        onValueChange={setQuery}
        maxLength={MESSAGE_SEARCH_MAX_LENGTH}
        placeholder={t("messages.searchPeople")}
        aria-label={t("messages.searchPeople")}
        disabled={busy}
      />
      <CommandList className="max-h-[min(26rem,60dvh)] px-1.5 pb-2">
        {groups.map(({ company, contacts: people }) => (
          <CommandGroup
            key={company?.id ?? "staff"}
            value={company?.id ?? "staff"}
            heading={company ? <bdi>{company.name}</bdi> : t("messages.tabs.team")}
          >
            {people.map((contact) => (
              <CommandItem
                key={contact.userId}
                value={contact.userId!}
                disabled={busy}
                onSelect={() => onPick(contact)}
                className="gap-3"
              >
                <CounterpartAvatar counterpart={contact} />
                <span className="grid min-w-0 flex-1 gap-0.5">
                  <bdi className="truncate font-bold">{contact.name}</bdi>
                  <CompanyLine person={contact} />
                </span>
                <RoleTag person={contact} />
              </CommandItem>
            ))}
          </CommandGroup>
        ))}
        {matches?.length ? (
          <CommandGroup heading={t("messages.searchHit.title")}>
            {matches.map((hit) => (
              <CommandItem
                key={hit.messageId}
                value={hit.messageId}
                disabled={busy}
                onSelect={() => onHit(hit)}
              >
                <span className="grid min-w-0 gap-0.5">
                  <bdi className="truncate font-bold">{hit.counterpart.name}</bdi>
                  <CompanyLine person={hit.counterpart} />
                  <bdi className="line-clamp-2 text-[13px] text-ink-muted">{hit.snippet}</bdi>
                </span>
              </CommandItem>
            ))}
          </CommandGroup>
        ) : null}
        {loading || failed ? null : (
          <CommandEmpty>{t(words ? "messages.empty.noMatch" : "messages.noContacts")}</CommandEmpty>
        )}
      </CommandList>
      {/* Outside the list: a listbox may only hold options, not live messages. */}
      {loading ? <LoadingRows rows={2} /> : null}
      {failed ? <LoadFailure error={hits.error} /> : null}
    </Command>
  );
}
