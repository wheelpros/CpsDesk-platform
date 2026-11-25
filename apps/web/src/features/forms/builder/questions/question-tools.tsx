import { ArrowDown, ArrowUp, Copy, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { toast } from "@/shared/ui/sonner";
import { useBuilderContext } from "../builder-context";
import type { DraftQuestion } from "../draft/draft";
import { moveQuestion, removeQuestion } from "../draft/draft-edits";

interface QuestionToolsProps {
  question: DraftQuestion;
  isFirst: boolean;
  isLast: boolean;
}

export function QuestionTools({ question, isFirst, isLast }: QuestionToolsProps) {
  const { t } = useTranslation();
  const { draft, update, duplicate, openQuestion } = useBuilderContext();
  const { key } = question;
  const tools = [
    {
      icon: ArrowUp,
      label: t("forms.builder.up"),
      off: isFirst,
      run: () => update(moveQuestion(draft, key, -1)),
    },
    {
      icon: ArrowDown,
      label: t("forms.builder.down"),
      off: isLast,
      run: () => update(moveQuestion(draft, key, 1)),
    },
    { icon: Copy, label: t("forms.builder.duplicate"), off: false, run: () => duplicate(key) },
    {
      icon: Trash2,
      label: t("forms.builder.deleteQuestion"),
      off: false,
      run: () => {
        openQuestion(null);
        update(removeQuestion(draft, key));
        toast.warning(t("forms.toast.questionDeleted"));
      },
    },
  ];
  return (
    <div className="flex items-center border-t border-line pt-2">
      {tools.map(({ icon: Icon, label, off, run }) => (
        <Button
          key={label}
          variant="ghost"
          size="icon"
          className="size-11"
          aria-label={label}
          title={label}
          disabled={off}
          onClick={run}
        >
          <Icon aria-hidden />
        </Button>
      ))}
      <Button
        variant="secondary"
        className="ms-auto h-11 tablet:h-10"
        onClick={() => openQuestion(null)}
      >
        {t("forms.builder.done")}
      </Button>
    </div>
  );
}
