import type { InquiryQuestionType } from "@cpsdesk/contracts";
import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";

interface QuestionToolbarProps {
  number: number;
  type: InquiryQuestionType;
  canMoveUp: boolean;
  canMoveDown: boolean;
  /** -1 moves it up a place, 1 down. */
  onMove: (step: -1 | 1) => void;
  onRemove: () => void;
}

/** The question's number and kind, with buttons to move it or take it out. */
export function QuestionToolbar(props: QuestionToolbarProps) {
  const { number, type, canMoveUp, canMoveDown, onMove, onRemove } = props;
  const { t } = useTranslation();
  const named = { number };
  return (
    <div className="flex items-center gap-2">
      <span className="text-xs font-extrabold text-ink-muted">
        {t("inquiries.builder.questions.heading", {
          number,
          kind: t(`inquiries.builder.questions.types.${type}`),
        })}
      </span>
      <div className="ms-auto flex items-center gap-1">
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          disabled={!canMoveUp}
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
