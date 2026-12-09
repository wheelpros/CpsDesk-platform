import { ArrowDown, ArrowUp, ChevronDown, Trash2 } from "lucide-react";
import type { UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";
import { Button } from "@/shared/ui/button";
import type { InquiryFormValues } from "../../model/inquiry-form-schema";

interface QuestionToolbarProps {
  form: UseFormReturn<InquiryFormValues>;
  index: number;
  open: boolean;
  bodyId: string;
  onToggle: () => void;
  canMoveDown: boolean;
  /** -1 moves it up a place, 1 down. */
  onMove: (step: -1 | 1) => void;
  onRemove: () => void;
}

/**
 * The question's heading, which opens and closes it: its number and type and,
 * while closed, its words and whether it needs a fix. Beside it, move and remove.
 */
export function QuestionToolbar(props: QuestionToolbarProps) {
  const { form, index, open, bodyId, onToggle, canMoveDown, onMove, onRemove } = props;
  const { t } = useTranslation();
  const number = index + 1;
  const named = { number };
  const [type, prompt, required] = form.watch([
    `questions.${index}.type`,
    `questions.${index}.prompt`,
    `questions.${index}.required`,
  ]);
  const needsFix = Boolean(form.getFieldState(`questions.${index}`, form.formState).error);

  return (
    <div className="flex items-start gap-2">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={bodyId}
        onClick={onToggle}
        className="grid min-w-0 flex-1 gap-0.5 rounded-lg text-start outline-none focus-visible:ring-3 focus-visible:ring-focus/30"
      >
        <span className="flex flex-wrap items-center gap-2 text-xs font-extrabold text-ink-muted">
          <ChevronDown
            aria-hidden
            className={cn("size-4 transition-transform", !open && "-rotate-90 rtl:rotate-90")}
          />
          {t("inquiries.builder.questions.heading", {
            number,
            kind: t(`inquiries.builder.questions.types.${type}`),
          })}
          {required && <span>· {t("inquiries.builder.questions.required")}</span>}
          {needsFix && (
            <span className="text-danger">· {t("inquiries.builder.steps.needsFix")}</span>
          )}
        </span>
        {!open && (
          <span className="truncate ps-6 text-sm text-ink">
            {prompt.trim() ? <bdi>{prompt}</bdi> : t("inquiries.builder.questions.untitled")}
          </span>
        )}
      </button>
      <div className="flex shrink-0 items-center gap-1">
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          disabled={index === 0}
          aria-label={t("inquiries.builder.questions.moveUp", named)}
          onClick={() => onMove(-1)}
        >
          <ArrowUp aria-hidden />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          disabled={!canMoveDown}
          aria-label={t("inquiries.builder.questions.moveDown", named)}
          onClick={() => onMove(1)}
        >
          <ArrowDown aria-hidden />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={t("inquiries.builder.questions.remove", named)}
          onClick={onRemove}
        >
          <Trash2 aria-hidden className="text-danger" />
        </Button>
      </div>
    </div>
  );
}
