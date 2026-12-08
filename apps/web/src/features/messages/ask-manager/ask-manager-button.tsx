import type { LinkOption } from "@cpsdesk/contracts";
import { MessageSquareText } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";
import { Button } from "@/shared/ui/button";
import { useAskManager } from "./use-ask-manager";

interface AskManagerButtonProps {
  /** The page's own item, put on the first message. */
  link: LinkOption;
  /** Only the icon on a phone, where the page's title needs the room. */
  compact?: boolean;
  className?: string;
}

/** "Message your account manager" on a project, phase, post or form, for the company's owner. */
export function AskManagerButton({ link, compact = false, className }: AskManagerButtonProps) {
  const { t } = useTranslation();
  const { available, pending, ask } = useAskManager(link);
  if (!available) return null;
  return (
    <Button
      type="button"
      variant="secondary"
      onClick={ask}
      disabled={pending}
      className={cn("gap-2", className)}
    >
      <MessageSquareText className="size-4 rtl:-scale-x-100" aria-hidden />
      <span className={cn(compact && "max-tablet:sr-only")}>{t("messages.askManager")}</span>
    </Button>
  );
}
