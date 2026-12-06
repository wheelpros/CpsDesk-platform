import type { ChatPage } from "@cpsdesk/contracts";
import { X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { CounterpartAvatar } from "../counterpart/counterpart-avatar";
import { PresenceText } from "../counterpart/presence-text";
import { useTypingIn } from "../state/typing-store";
import { LinkedItems } from "./linked-items";

/** About the other side of the chat, beside it on wide screens. */
export function DetailsPanel({ page, onClose }: { page: ChatPage; onClose: () => void }) {
  const { t } = useTranslation();
  const typing = useTypingIn(page.chat.id);
  const { counterpart } = page.chat;
  return (
    <aside aria-labelledby="chat-details-title" className="flex h-full flex-col bg-surface">
      <div className="flex min-h-15.5 items-center justify-between border-b border-line px-3.5">
        <h2 id="chat-details-title" className="font-bold">
          {t("messages.details.title")}
        </h2>
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={onClose}
          aria-label={t("messages.details.close")}
        >
          <X aria-hidden />
        </Button>
      </div>
      <div className="flex-1 overflow-y-auto px-4 pb-4">
        <div className="grid justify-items-center gap-1 px-2 pt-5 pb-3 text-center">
          <CounterpartAvatar counterpart={counterpart} online={page.presence?.online} size="lg" />
          <p className="mt-2 text-base font-bold">
            <bdi>{counterpart.name}</bdi>
          </p>
          <p className="text-[12.5px] text-ink-muted">
            <PresenceText presence={page.presence} typing={typing} />
          </p>
        </div>
        <dl className="border-t border-line py-2.5">
          <dt className="text-[11.5px] text-ink-muted">{t("messages.details.role")}</dt>
          <dd className="mt-0.5">{t(`messages.roles.${counterpart.role}`)}</dd>
        </dl>
        <LinkedItems chatId={page.chat.id} />
        {page.chat.readOnly && (
          <p className="rounded-lg bg-warn-soft px-3 py-2 text-[13px] text-warn">
            {t("messages.readOnly.short")}
          </p>
        )}
      </div>
    </aside>
  );
}
