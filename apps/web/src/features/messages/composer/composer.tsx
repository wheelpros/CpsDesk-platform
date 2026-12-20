import { isolate } from "@/shared/lib/bidi";
import { MESSAGE_MAX_LENGTH, type LinkOption } from "@cpsdesk/contracts";
import { SendHorizontal } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { useIsPhone } from "@/shared/hooks/use-is-phone";
import { Button } from "@/shared/ui/button";
import { Textarea } from "@/shared/ui/textarea";
import { AttachedLink } from "../links/attached-link";
import { LinkPicker } from "../links/link-picker";
import { useChangeMessage } from "../thread/message/actions/use-change-message";
import type { ComposerMode } from "./composer-mode";
import { ComposerStrip } from "./composer-strip";
import { useSendMessage } from "./use-send-message";
import { useTypingSignal } from "./use-typing-signal";

interface ComposerProps {
  chatId: string;
  recipient: string;
  mode: ComposerMode;
  onModeChange: (mode: ComposerMode) => void;
  /** An item to go out with the first message, such as the page the chat was opened from. */
  initialLink?: LinkOption | null;
}

/** The message box. Enter sends on a keyboard; on a phone Enter is a new line and the button sends. */
export function Composer({
  chatId,
  recipient,
  mode,
  onModeChange,
  initialLink = null,
}: ComposerProps) {
  const { t } = useTranslation();
  const isPhone = useIsPhone();
  const box = useRef<HTMLTextAreaElement>(null);
  const [draft, setDraft] = useState("");
  const [link, setLink] = useState(initialLink);
  const editing = mode?.kind === "edit";
  const { send } = useSendMessage(chatId);
  const { edit } = useChangeMessage(chatId);
  const signalTyping = useTypingSignal(chatId);

  useEffect(() => {
    if (mode?.kind === "edit") setDraft(mode.message.body);
    if (mode) box.current?.focus();
  }, [mode]);

  function cancel() {
    if (editing) setDraft("");
    onModeChange(null);
  }

  function submit(event?: FormEvent) {
    event?.preventDefault();
    const body = draft.trim();
    if (!body || edit.isPending) return;
    if (editing) {
      edit.mutate({ message: mode.message, body }, { onSuccess: cancel });
      return;
    }
    send(body, mode?.kind === "reply" ? mode.message : null, link);
    setDraft("");
    setLink(null);
    onModeChange(null);
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Escape" && mode) cancel();
    if (event.key !== "Enter" || event.shiftKey || isPhone || event.nativeEvent.isComposing) return;
    event.preventDefault();
    submit();
  }

  return (
    <div className="border-t border-line bg-surface px-3.5 pt-2.5 pb-3">
      {mode && <ComposerStrip mode={mode} onCancel={cancel} />}
      {link && !editing && <AttachedLink card={link} onRemove={() => setLink(null)} />}
      <form onSubmit={submit} className="flex items-center gap-2">
        {!editing && (
          <LinkPicker
            onPick={(picked) => {
              setLink(picked);
              box.current?.focus();
            }}
          />
        )}
        <div className="min-w-0 flex-1 mt-2">
          <Textarea
            ref={box}
            rows={1}
            dir="auto"
            maxLength={MESSAGE_MAX_LENGTH}
            value={draft}
            onChange={(event) => {
              setDraft(event.target.value);
              if (mode?.kind !== "edit") signalTyping();
            }}
            onKeyDown={onKeyDown}
            placeholder={t("messages.messageTo", { name: isolate(recipient) })}
            aria-label={t("messages.typeMessage")}
            className="field-sizing-content max-h-36 min-h-11 resize-none"
          />
        </div>
        <Button
          type="submit"
          size="icon"
          disabled={!draft.trim() || edit.isPending}
          aria-label={t(editing ? "messages.save" : "messages.send")}
        >
          <SendHorizontal className="rtl:-scale-x-100" aria-hidden />
        </Button>
      </form>
    </div>
  );
}
