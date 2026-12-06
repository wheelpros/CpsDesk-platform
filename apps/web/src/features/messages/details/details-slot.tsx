import type { ChatPage } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { useMediaQuery } from "@/shared/hooks/use-media-query";
import { Sheet, SheetContent, SheetTitle } from "@/shared/ui/sheet";
import { DetailsPanel } from "./details-panel";

/** Room for three columns: the list, the chat and the details. */
export const ROOMY_QUERY = "(min-width: 1180px)";

interface DetailsSlotProps {
  page: ChatPage;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** The details as a third column where there is room, and as a sheet over the chat where not. */
export function DetailsSlot({ page, open, onOpenChange }: DetailsSlotProps) {
  const { t } = useTranslation();
  const roomy = useMediaQuery(ROOMY_QUERY);
  const close = () => onOpenChange(false);
  if (roomy) {
    if (!open) return null;
    return (
      <div className="w-75 shrink-0 border-s border-line">
        <DetailsPanel page={page} onClose={close} />
      </div>
    );
  }
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="end" className="w-[min(20rem,100%)]" aria-describedby={undefined}>
        <SheetTitle className="sr-only">{t("messages.details.title")}</SheetTitle>
        <DetailsPanel page={page} onClose={close} />
      </SheetContent>
    </Sheet>
  );
}
