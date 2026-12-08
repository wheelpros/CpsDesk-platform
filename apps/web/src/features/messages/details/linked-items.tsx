import { useTranslation } from "react-i18next";
import { LinkCard } from "../links/link-card";
import { linkedIn, linkKey } from "../links/linked-in";
import { useThread } from "../thread/use-thread";

/** The portal items this chat has pointed at, in the details panel. */
export function LinkedItems({ chatId }: { chatId: string }) {
  const { t } = useTranslation();
  const cards = linkedIn(useThread(chatId).messages);
  if (!cards.length) return null;
  return (
    <section aria-labelledby="chat-linked-items" className="grid gap-2 border-t border-line py-3">
      <h3 id="chat-linked-items" className="text-[11.5px] text-ink-muted">
        {t("messages.details.linked")}
      </h3>
      <ul className="grid gap-2">
        {cards.map((card) => (
          <li key={linkKey(card)}>
            <LinkCard card={card} />
          </li>
        ))}
      </ul>
    </section>
  );
}
