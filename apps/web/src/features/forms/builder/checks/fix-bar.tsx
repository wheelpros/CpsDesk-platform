import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { useBuilderContext } from "../builder-context";
import { useCheckText } from "./check-note";
import type { Check } from "./checks";
import { questionsOf } from "../draft/draft";
import { FieldTick } from "./field-tick";

const ALL_FIXED_MS = 1800;

/** True for a moment after the last problem is fixed. */
function useJustFixed(left: number): boolean {
  const [before, setBefore] = useState(left);
  const [isFixed, setIsFixed] = useState(false);
  if (left !== before) {
    setBefore(left);
    setIsFixed(left === 0);
  }
  useEffect(() => {
    if (!isFixed) return;
    const timer = setTimeout(() => setIsFixed(false), ALL_FIXED_MS);
    return () => clearTimeout(timer);
  }, [isFixed]);
  return isFixed;
}

const BAR =
  "note-in sticky bottom-20.5 z-10 flex items-center gap-2 rounded-2xl border border-line bg-surface p-2.5 shadow-dialog tablet:bottom-5 tablet:gap-3 tablet:p-3";

/** Floats over the form while something is missing, one thing at a time, and takes the person to it. */
export function FixBar() {
  const { t } = useTranslation();
  const { outstanding, goTo } = useBuilderContext();
  const [at, setAt] = useState(0);
  const isFixed = useJustFixed(outstanding.length);
  if (!outstanding.length) {
    return (
      <div role="status">
        {isFixed && (
          <div className={BAR}>
            <FieldTick />
            <strong>{t("forms.fix.allFixed")}</strong>
          </div>
        )}
      </div>
    );
  }
  const index = Math.min(at, outstanding.length - 1);
  const step = (by: number) => setAt((index + by + outstanding.length) % outstanding.length);
  return (
    <div className={BAR}>
      <span
        className="grid size-8.5 shrink-0 place-items-center rounded-full bg-danger font-bold text-on-solid tabular-nums"
        aria-hidden
      >
        {outstanding.length}
      </span>
      <FixText check={outstanding[index]!} count={outstanding.length} />
      {outstanding.length > 1 && (
        <>
          <Button
            variant="ghost"
            size="icon"
            className="hidden tablet:inline-flex"
            aria-label={t("forms.fix.previous")}
            onClick={() => step(-1)}
          >
            <ChevronLeft className="rtl:rotate-180" aria-hidden />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="size-11 tablet:size-10"
            aria-label={t("forms.fix.next")}
            onClick={() => step(1)}
          >
            <ChevronRight className="rtl:rotate-180" aria-hidden />
          </Button>
        </>
      )}
      <Button className="h-11 tablet:h-10" onClick={() => goTo(outstanding[index]!)}>
        {t("forms.fix.fix")}
      </Button>
    </div>
  );
}

function FixText({ check, count }: { check: Check; count: number }) {
  const { t } = useTranslation();
  const { draft, sectioned } = useBuilderContext();
  const textOf = useCheckText();
  const question = questionsOf(draft).findIndex(({ key }) => key === check.questionKey);
  const section = draft.sections.findIndex(({ key }) => key === check.sectionKey);
  const place =
    question >= 0
      ? t("forms.fix.question", { number: question + 1 })
      : sectioned && section >= 0
        ? t("forms.fix.section", { number: section + 1 })
        : "";
  return (
    <p role="status" className="grid min-w-0 flex-1">
      <strong className="text-sm">{t("forms.fix.count", { count })}</strong>
      <span className="line-clamp-2 text-[13px] text-ink-muted">
        {place} {textOf(check)}
      </span>
    </p>
  );
}
