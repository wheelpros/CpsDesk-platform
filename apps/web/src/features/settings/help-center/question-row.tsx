import type { HelpQuestion } from "@cpsdesk/contracts";
import { Pencil } from "lucide-react";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { MoveButtons, type RowPosition } from "../ordered-list/move-buttons";
import { RemoveQuestionButton } from "./remove-question-button";

interface QuestionRowProps {
  question: HelpQuestion;
  position: RowPosition;
  moving: boolean;
  onMove: (step: -1 | 1) => void;
  onEdit: () => void;
}

export function QuestionRow({ question, position, moving, onMove, onEdit }: QuestionRowProps) {
  const { t } = useTranslation();
  const named = { question: isolate(question.question) };
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-4 tablet:flex-nowrap tablet:px-6">
      <span className="flex w-full min-w-0 flex-wrap items-center gap-2 text-[15px] font-bold tablet:flex-1">
        <bdi className="wrap-anywhere">{question.question}</bdi>
        {question.hidden && <Badge variant="warn">{t("helpCenter.write.hidden")}</Badge>}
      </span>
      <span className="flex shrink-0 flex-wrap gap-1.5">
        <MoveButtons
          position={position}
          moving={moving}
          labels={{
            up: t("helpCenter.write.moveUp", named),
            down: t("helpCenter.write.moveDown", named),
          }}
          onMove={onMove}
        />
        <Button variant="secondary" size="sm" className="h-10" onClick={onEdit}>
          <Pencil aria-hidden />
          {t("helpCenter.write.edit")}
        </Button>
        <RemoveQuestionButton question={question} />
      </span>
    </li>
  );
}
