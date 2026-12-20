import { CircleAlert } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/tooltip";

/** Radix handles hover, focus and dismissal. A tap should also reveal the hint. */
export function LegalNameHelp() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  return (
    <Tooltip open={open} onOpenChange={setOpen}>
      <TooltipTrigger
        type="button"
        aria-label={t("companySettings.company.legalNameHelp")}
        className="-my-1 inline-grid size-6 shrink-0 place-items-center rounded-full text-ink-muted hover:bg-nav-hover hover:text-ink"
        onClick={(event) => {
          event.preventDefault();
          setOpen(true);
        }}
      >
        <CircleAlert className="size-4" aria-hidden />
      </TooltipTrigger>
      <TooltipContent side="top" collisionPadding={12} className="max-w-64">
        {t("companySettings.company.legalNameHint")}
      </TooltipContent>
    </Tooltip>
  );
}
