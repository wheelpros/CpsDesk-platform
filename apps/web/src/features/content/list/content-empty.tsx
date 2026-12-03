import { PanelsTopLeft, SearchX } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/skeleton";

interface ContentEmptyProps {
  filtered: boolean;
  onClear: () => void;
  /** What an empty page means for this reader. */
  hint: string;
  /** Inside the list card, which already draws the frame. */
  bare?: boolean;
}

/** Nothing yet, or nothing matching: each says what to do next. */
export function ContentEmpty({ filtered, onClear, hint, bare }: ContentEmptyProps) {
  const { t } = useTranslation();
  const Icon = filtered ? SearchX : PanelsTopLeft;
  return (
    <div
      className={cn(
        "grid justify-items-center gap-2 px-6 py-12 text-center",
        !bare && "rounded-panel border border-line bg-surface",
      )}
    >
      <Icon className="size-8 text-ink-faint" aria-hidden />
      <p className="font-bold">{t(filtered ? "content.empty.noMatch" : "content.empty.none")}</p>
      <p className="text-[13px] text-ink-muted">
        {filtered ? t("content.empty.noMatchHint") : hint}
      </p>
      {filtered && (
        <Button variant="secondary" className="mt-2" onClick={onClear}>
          {t("content.filters.clear")}
        </Button>
      )}
    </div>
  );
}

export function ContentSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-3 min-[30rem]:grid-cols-2 tablet:grid-cols-[repeat(auto-fill,minmax(14.5rem,1fr))]">
      {Array.from({ length: 6 }, (_, index) => (
        <Skeleton key={index} className="h-72 rounded-panel" />
      ))}
    </div>
  );
}
