import { EXTRA_CONTRACT_SECTIONS } from "@cpsdesk/contracts";
import { Plus } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useTextEditor } from "../text/text-editor";
import { addOwnSection, removeOwnSection, removeSection } from "../text/text-edits";
import { AddSectionsDialog } from "../extras/add-sections-dialog";
import { OwnSectionFields } from "../extras/own-section-fields";
import { RemovableSection } from "../extras/removable-section";
import { SectionFields } from "../parts/section-fields";

/** Only a plus at first. The sections someone adds appear above it, open to write in. */
export function MoreQuestion() {
  const { t } = useTranslation();
  const { text, edit } = useTextEditor();
  const [adding, setAdding] = useState(false);
  const added = EXTRA_CONTRACT_SECTIONS.filter((section) => text.sections.includes(section));

  function writeOwn() {
    edit(addOwnSection(crypto.randomUUID()));
    setAdding(false);
  }

  return (
    <div className="grid gap-3.5">
      {added.map((section) => (
        <RemovableSection
          key={section}
          title={t(`contracts.paper.sections.${section}`)}
          onRemove={() => edit(removeSection(section))}
        >
          <SectionFields section={section} />
        </RemovableSection>
      ))}
      {text.own.map((section) => (
        <RemovableSection
          key={section.id}
          title={section.title.trim() || t("contracts.paper.ownSection")}
          onRemove={() => edit(removeOwnSection(section.id))}
        >
          <OwnSectionFields section={section} />
        </RemovableSection>
      ))}
      <button
        type="button"
        onClick={() => setAdding(true)}
        className="flex min-h-16 w-full items-center justify-center gap-3 rounded-panel border-[1.5px] border-dashed border-field-line bg-surface font-bold outline-none hover:border-brand hover:bg-nav-hover focus-visible:ring-3 focus-visible:ring-focus/30"
      >
        <span
          aria-hidden
          className="grid size-9 place-items-center rounded-full bg-brand text-brand-ink"
        >
          <Plus className="size-5" />
        </span>
        {t("contracts.form.more.add")}
      </button>
      {adding && <AddSectionsDialog onWriteOwn={writeOwn} onClose={() => setAdding(false)} />}
    </div>
  );
}
