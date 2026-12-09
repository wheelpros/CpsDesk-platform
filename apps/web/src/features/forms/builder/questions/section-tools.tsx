import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { toast } from "@/shared/ui/sonner";
import { useBuilderContext } from "../builder-context";
import { moveSection, removeSection } from "../draft/draft-edits";
import { DeleteSectionDialog } from "./delete-section-dialog";

import type { SectionHeaderProps } from "./section-header";

/** Move a section up or down, or delete it once confirmed. */
export function SectionTools({ section, index }: SectionHeaderProps) {
  const { t } = useTranslation();
  const { draft, update, openSection } = useBuilderContext();
  const [isAsking, setIsAsking] = useState(false);

  const remove = (keepQuestions: boolean) => {
    setIsAsking(false);
    const next = removeSection(draft, section.key, keepQuestions);
    update(next);
    openSection(next.sections[Math.max(0, index - 1)]!.key);
    toast.warning(
      t(keepQuestions ? "forms.toast.sectionDeletedKept" : "forms.toast.sectionDeleted"),
    );
  };

  const tools = [
    {
      icon: ArrowUp,
      label: t("forms.builder.sectionUp"),
      off: index === 0,
      run: () => update(moveSection(draft, section.key, -1)),
    },
    {
      icon: ArrowDown,
      label: t("forms.builder.sectionDown"),
      off: index === draft.sections.length - 1,
      run: () => update(moveSection(draft, section.key, 1)),
    },
    {
      icon: Trash2,
      label: t("forms.builder.sectionDelete"),
      off: false,
      run: () => (section.questions.length ? setIsAsking(true) : remove(false)),
    },
  ];
  return (
    <div className="flex shrink-0">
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
      {isAsking && (
        <DeleteSectionDialog
          section={section}
          onClose={() => setIsAsking(false)}
          onKeep={() => remove(true)}
          onDelete={() => remove(false)}
        />
      )}
    </div>
  );
}
