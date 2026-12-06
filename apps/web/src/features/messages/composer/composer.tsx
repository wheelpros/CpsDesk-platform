import { MESSAGE_MAX_LENGTH } from "@cpsdesk/contracts";
import { SendHorizontal } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { useIsPhone } from "@/shared/hooks/use-is-phone";
import { Button } from "@/shared/ui/button";
import { Textarea } from "@/shared/ui/textarea";
import { useChangeMessage } from "../thread/message/actions/use-change-message";
import type { ComposerMode } from "./composer-mode";
import { ComposerStrip } from "./composer-strip";
import { useSendMessage } from "./use-send-message";
import { useTypingSignal } from "./use-typing-signal";

interface ComposerProps {
  chatId: string;
  mode: ComposerMode;
  onModeChange: (mode: ComposerMode) => void;
}

/** The message box. Enter sends on a keyboard; on a phone Enter is a new line and the button sends. */
export function Composer({ chatId, mode, onModeChange }: ComposerProps) {
  const { t } = useTranslation();
  const isPhone = useIsPhone();
  const box = useRef<HTMLTextAreaElement>(null);
  const [draft, setDraft] = useState("");
  const { send } = useSendMessage(chatId);
  const { edit } = useChangeMessage(chatId);
  const signalTyping = useTypingSignal(chatId);

  useEffect(() => {
    if (mode?.kind === "edit") setDraft(mode.message.body);
    if (mode) box.current?.focus();
  }, [mode]);

  function cancel() {
    if (mode?.kind === "edit") setDraft("");
    onModeChange(null);
  }

  function submit(event?: FormEvent) {
    event?.preventDefault();
    const body = draft.trim();
    if (!body || edit.isPending) return;
    if (mode?.kind === "edit") {
      edit.mutate({ message: mode.message, body }, { onSuccess: cancel });
      return;
    }
    send(body, mode?.kind === "reply" ? mode.message : null);
    setDraft("");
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
      <form onSubmit={submit} className="flex items-end gap-2">
        <div className="min-w-0 flex-1">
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
            placeholder={t("messages.typeMessage")}
            aria-label={t("messages.typeMessage")}
            className="field-sizing-content max-h-36 min-h-11 resize-none"
          />
        </div>
        <Button
          type="submit"
          size="icon"
          disabled={!draft.trim() || edit.isPending}
          aria-label={t(mode?.kind === "edit" ? "messages.save" : "messages.send")}
        >
          <SendHorizontal className="rtl:-scale-x-100" aria-hidden />
        </Button>
      </form>
    </div>
  );
}
