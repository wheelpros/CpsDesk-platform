import { isolate } from "@/shared/lib/bidi";
import { messagePreview, type ChatEvent } from "@cpsdesk/contracts";
import type { TFunction } from "i18next";
import { toast } from "sonner";

interface ToastContext {
  /** The chat is on screen, so the message is seen without a toast. */
  isWatching: (chatId: string) => boolean;
  open: (chatId: string) => void;
  t: TFunction;
}

/**
 * A new message from the other side, while the person is elsewhere in the
 * portal. One toast per chat: a second message replaces the first.
 */
export function toastNewMessage(event: ChatEvent, { isWatching, open, t }: ToastContext): void {
  if (event.type !== "message.created" || event.muted) return;
  const { message } = event;
  if (message.sender.mine || isWatching(message.chatId)) return;
  toast.success(isolate(message.sender.name), {
    id: `message-${message.chatId}`,
    description: isolate(messagePreview(message.body)),
    action: { label: t("messages.toast.open"), onClick: () => open(message.chatId) },
  });
}
