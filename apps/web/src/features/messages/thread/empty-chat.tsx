import { MessagesSquare } from "lucide-react";
import { useTranslation } from "react-i18next";

/** The chat pane before a chat is picked. */
export function EmptyChat() {
  const { t } = useTranslation();
  return (
    <div className="grid flex-1 place-content-center justify-items-center gap-2 bg-canvas p-6 text-center">
      <MessagesSquare className="size-11 text-ink-faint" aria-hidden />
      <h2 className="text-lg font-bold">{t("messages.pick.title")}</h2>
      <p className="max-w-xs text-ink-muted">{t("messages.pick.body")}</p>
    </div>
  );
}
