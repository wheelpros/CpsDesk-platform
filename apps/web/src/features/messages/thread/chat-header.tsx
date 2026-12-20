import { RoleTag } from "../counterpart/role-tag";
import { CompanyLine } from "../counterpart/company-line";
import type { ChatPage } from "@cpsdesk/contracts";
import { ArrowLeft, PanelRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { CounterpartAvatar } from "../counterpart/counterpart-avatar";
import { PresenceText } from "../counterpart/presence-text";
import { useTypingIn } from "../state/typing-store";
import { ChatMuteMenu } from "./chat-mute-menu";

interface ChatHeaderProps {
  page: ChatPage;
  detailsOpen: boolean;
  onToggleDetails: () => void;
  /** Back to the list, on a phone. */
  onBack: () => void;
}

/** Who the chat is with, whether they are here, and the details toggle. */
export function ChatHeader({ page, detailsOpen, onToggleDetails, onBack }: ChatHeaderProps) {
  const { t } = useTranslation();
  const typing = useTypingIn(page.chat.id);
  const { counterpart } = page.chat;
  return (
    <header className="flex min-h-15.5 items-center gap-2 border-b border-line bg-surface px-3 py-2">
      <Button
        variant="ghost"
        size="icon-sm"
        onClick={onBack}
        aria-label={t("messages.back")}
        className="tablet:hidden"
      >
        <ArrowLeft className="rtl:rotate-180" aria-hidden />
      </Button>
      <CounterpartAvatar counterpart={counterpart} online={page.presence?.online} />
      <div className="grid min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <h2 className="truncate text-[15px] font-bold">
            <bdi>{counterpart.name}</bdi>
          </h2>
          <RoleTag person={counterpart} />
        </div>
        <CompanyLine person={counterpart} />
        <p className="truncate text-[12.5px] text-ink-muted" aria-live="polite">
          <PresenceText presence={page.presence} typing={typing} />
        </p>
      </div>
      <ChatMuteMenu chat={page.chat} />
      <Button
        variant="ghost"
        size="icon-sm"
        onClick={onToggleDetails}
        aria-pressed={detailsOpen}
        aria-label={t("messages.details.toggle")}
      >
        <PanelRight className="rtl:-scale-x-100" aria-hidden />
      </Button>
    </header>
  );
}
