import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";

interface ReplyQuoteProps {
  senderName: string;
  preview: string;
  deleted: boolean;
  /** Jumps to the quoted message, when it is loaded. */
  onClick?: () => void;
  className?: string;
}

/** The message a reply answers: who wrote it and its first line. */
export function ReplyQuote({ senderName, preview, deleted, onClick, className }: ReplyQuoteProps) {
  const { t } = useTranslation();
  const body = (
    <>
      <bdi className="block truncate font-bold text-brand">{senderName}</bdi>
      <span className={cn("block truncate text-ink-muted", deleted && "italic")}>
        {deleted ? t("messages.deletedQuote") : <bdi>{preview}</bdi>}
      </span>
    </>
  );
  const box = cn(
    "block min-w-0 rounded-md border-s-3 border-brand bg-ink/5 px-2 py-1 text-start text-[12.5px]",
    className,
  );
  if (!onClick) return <span className={box}>{body}</span>;
  return (
    <button type="button" onClick={onClick} className={cn(box, "w-full hover:bg-ink/10")}>
      <span className="sr-only">{t("messages.goToQuoted")}</span>
      {body}
    </button>
  );
}
