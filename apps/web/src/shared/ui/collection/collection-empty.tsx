import { SearchX, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";

interface CollectionEmptyProps {
  filtered: boolean;
  onClear: () => void;
  /** Shown when there is nothing at all yet. */
  icon: LucideIcon;
  title: string;
  hint: string;
  action?: ReactNode;
}

/** Nothing yet, or nothing matching: each says what to do next. */
export function CollectionEmpty({
  filtered,
  onClear,
  icon,
  title,
  hint,
  action,
}: CollectionEmptyProps) {
  const { t } = useTranslation();
  const Icon = filtered ? SearchX : icon;
  return (
    <div className="grid justify-items-center gap-2 rounded-panel border border-line bg-surface px-6 py-12 text-center">
      <Icon className="size-8 text-ink-faint" aria-hidden />
      <p className="font-bold">{filtered ? t("shared.filters.noMatch") : title}</p>
      <p className="text-[13px] text-ink-muted">
        {filtered ? t("shared.filters.noMatchHint") : hint}
      </p>
      {filtered ? (
        <Button variant="secondary" className="mt-2" onClick={onClear}>
          {t("shared.filters.clear")}
        </Button>
      ) : (
        action && <div className="mt-2">{action}</div>
      )}
    </div>
  );
}
