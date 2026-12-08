import { Pencil, Reply, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { ReplyQuote } from "../thread/message/reply-quote";
import type { ComposerMode } from "./composer-mode";

/** Above the box: the message being answered or edited, with a way out. */
export function ComposerStrip({
  mode,
  onCancel,
}: {
  mode: NonNullable<ComposerMode>;
  onCancel: () => void;
}) {
  const { t } = useTranslation();
  const Icon = mode.kind === "reply" ? Reply : Pencil;
  return (
    <div className="mb-2 flex items-center gap-2 rounded-lg bg-field p-1.5 ps-2.5 text-ink-muted">
      <Icon className="size-4 shrink-0 rtl:-scale-x-100" aria-hidden />
      <span className="grid min-w-0 flex-1 gap-0.5">
        <span className="text-[11px] font-bold">
          {t(mode.kind === "reply" ? "messages.replyingTo" : "messages.editing")}
        </span>
        {mode.kind === "reply" && (
          <ReplyQuote
            senderName={mode.message.sender.mine ? t("messages.you") : mode.message.sender.name}
            preview={mode.message.body}
            deleted={false}
          />
        )}
      </span>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        onClick={onCancel}
        aria-label={t("messages.cancel")}
      >
        <X aria-hidden />
      </Button>
    </div>
  );
}
