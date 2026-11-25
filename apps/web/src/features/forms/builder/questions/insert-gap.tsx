import { Plus, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { cn } from "@/shared/lib/cn";
import { useBuilderContext } from "../builder-context";
import { KindPicker } from "./kind-picker";

interface InsertGapProps {
  index: number;
  /** How many questions there are, so the last gap can say "Add question". */
  count: number;
}

/** Between two questions: a quiet "+" that opens the kinds of answer. */
export function InsertGap({ index, count }: InsertGapProps) {
  const { t } = useTranslation();
  const { insertAt, askWhere } = useBuilderContext();
  const isEnd = index === count;
  if (insertAt === index) {
    return (
      <div className="my-2 grid gap-2 rounded-2xl border border-line p-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-bold">{t("forms.builder.whatKind")}</p>
          <Button
            variant="ghost"
            size="icon"
            className="size-11 tablet:size-9"
            aria-label={t("shared.cancel")}
            onClick={() => askWhere(null)}
          >
            <X aria-hidden />
          </Button>
        </div>
        <KindPicker index={index} />
      </div>
    );
  }
  if (isEnd) {
    return (
      <button
        type="button"
        onClick={() => askWhere(index)}
        className="mt-2 flex h-13.5 items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[color-mix(in_srgb,var(--tint)_35%,var(--surface))] text-sm font-bold text-ink hover:bg-[color-mix(in_srgb,var(--tint)_8%,var(--surface))]"
      >
        <Plus className="size-4 text-(--tint)" aria-hidden />
        {t("forms.builder.addQuestion")}
      </button>
    );
  }
  return (
    <button
      type="button"
      aria-label={t("forms.builder.insertHere")}
      onClick={() => askWhere(index)}
      className={cn(
        "group relative grid h-11 w-full place-items-center tablet:h-6.5",
        "before:absolute before:inset-x-0 before:top-1/2 before:h-0.5 before:bg-(--tint) before:opacity-0 hover:before:opacity-50 focus-visible:before:opacity-50",
      )}
    >
      <span className="relative inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1 text-[13px] font-bold text-ink opacity-75 tablet:opacity-0 tablet:group-hover:opacity-100 tablet:group-focus-visible:opacity-100 [@media(hover:none)]:opacity-75">
        <Plus className="size-4 text-(--tint)" aria-hidden />
        <span className="max-tablet:hidden" aria-hidden>
          {t("forms.builder.insertHere")}
        </span>
      </span>
    </button>
  );
}
