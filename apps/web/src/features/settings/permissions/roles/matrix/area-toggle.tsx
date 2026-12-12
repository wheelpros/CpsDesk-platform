import type { PermissionArea } from "@cpsdesk/permissions";
import { ChevronDown } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";

interface AreaToggleProps {
  area: PermissionArea;
  open: boolean;
  unsaved: boolean;
  onToggle: () => void;
}

/** An area's name as the button that opens and closes it, with a dot while it has unsaved switches. */
export function AreaToggle({ area, open, unsaved, onToggle }: AreaToggleProps) {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      aria-expanded={open}
      onClick={onToggle}
      className="flex w-full items-center gap-2 text-start text-[13px] font-semibold text-ink outline-none focus-visible:underline"
    >
      <ChevronDown
        aria-hidden
        className={cn(
          "size-4 shrink-0 text-ink-muted transition-transform",
          !open && "-rotate-90 rtl:rotate-90",
        )}
      />
      {t(`settings.permissions.areas.${area}`)}
      {unsaved && (
        <span className="size-1.5 rounded-full bg-accent">
          <span className="sr-only">{t("settings.permissions.areaUnsaved")}</span>
        </span>
      )}
    </button>
  );
}
