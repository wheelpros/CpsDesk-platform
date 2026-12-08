import type { ChatSummary, MuteDuration } from "@cpsdesk/contracts";
import { Bell, BellOff, BellRing } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { useMuteChat } from "./use-mute-chat";

const MUTE_FOR: readonly Exclude<MuteDuration, "off">[] = ["8h", "1w", "always"];

/** The bell in the chat's header: how long to stay quiet, or to listen again. */
export function ChatMuteMenu({ chat }: { chat: ChatSummary }) {
  const { t } = useTranslation();
  const mute = useMuteChat(chat.id);
  const muted = chat.mutedUntil !== null;
  return (
    <DropdownMenu>
      <Button asChild variant="ghost" size="icon-sm">
        <DropdownMenuTrigger
          aria-label={t(muted ? "messages.mute.mutedLabel" : "messages.mute.label")}
          disabled={mute.isPending}
        >
          {muted ? <BellOff aria-hidden /> : <Bell aria-hidden />}
        </DropdownMenuTrigger>
      </Button>
      <DropdownMenuContent align="end" className="min-w-48">
        {muted && (
          <>
            <DropdownMenuItem onSelect={() => mute.mutate("off")}>
              <BellRing aria-hidden />
              {t("messages.mute.off")}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
          </>
        )}
        {MUTE_FOR.map((duration) => (
          <DropdownMenuItem key={duration} onSelect={() => mute.mutate(duration)}>
            <BellOff aria-hidden />
            {t(`messages.mute.for.${duration}`)}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
