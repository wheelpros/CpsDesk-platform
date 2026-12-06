import type { MessageLinkCard } from "@cpsdesk/contracts";
import { X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { LinkCard } from "./link-card";

/** The item going out with the next message, above the box, with a way to take it off. */
export function AttachedLink({ card, onRemove }: { card: MessageLinkCard; onRemove: () => void }) {
  const { t } = useTranslation();
  return (
    <div className="mb-2 flex items-center gap-2">
      <LinkCard card={card} opens={false} className="flex-1" />
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        onClick={onRemove}
        aria-label={t("messages.links.remove")}
      >
        <X aria-hidden />
      </Button>
    </div>
  );
}
