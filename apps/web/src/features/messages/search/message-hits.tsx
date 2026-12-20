import type { MessageSearchHit } from "@cpsdesk/contracts";
import { useQuery } from "@tanstack/react-query";
import { SearchX } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useDebouncedValue } from "@/shared/hooks/use-debounced-value";
import { LoadFailure } from "@/shared/ui/load-failure";
import { LoadingRows } from "@/shared/ui/loading-rows";
import { messageSearchQuery } from "../messages-queries";
import { MessageHitRow } from "./message-hit-row";

interface MessageHitsProps {
  /** Long enough to search; shorter words only filter the chat names. */
  words: string;
  allowedIds: Set<string> | undefined;
  /** How many chats matched by name, so an empty search says so once. */
  chatMatches: number;
  onOpen: (hit: MessageSearchHit) => void;
}

/** Under the chats a search matched by name: the messages that hold the words. */
export function MessageHits({ allowedIds, words, chatMatches, onOpen }: MessageHitsProps) {
  const { t } = useTranslation();
  const settled = useDebouncedValue(words);
  const hits = useQuery(messageSearchQuery(settled));

  if (hits.isPending) return <LoadingRows rows={3} />;
  if (hits.isError) return <LoadFailure error={hits.error} />;
  const matches = hits.data.items.filter((hit) => !allowedIds || allowedIds.has(hit.chatId));
  if (!matches.length) {
    if (chatMatches) return null;
    return (
      <p className="grid justify-items-center gap-2 px-6 py-10 text-center text-ink-muted">
        <SearchX className="size-7 text-ink-faint" aria-hidden />
        {t("messages.empty.noMatch")}
      </p>
    );
  }
  return (
    <section aria-labelledby="message-hits" className="border-t border-line pt-1.5">
      <h2 id="message-hits" className="px-3 py-1.5 text-[11.5px] font-bold text-ink-muted">
        {t("messages.searchHit.title")}
      </h2>
      <ul>
        {matches.map((hit) => (
          <li key={hit.messageId}>
            <MessageHitRow hit={hit} onOpen={() => onOpen(hit)} />
          </li>
        ))}
      </ul>
    </section>
  );
}
