import {
  EXTRA_CONTRACT_SECTIONS,
  CONTRACT_OWN_SECTION_LIMIT,
  type ExtraContractSection,
} from "@cpsdesk/contracts";
import { Check, PenLine, Plus, type LucideIcon } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";
import { Button } from "@/shared/ui/button";
import { SheetDialog } from "@/shared/ui/sheet-dialog";
import { useTextEditor } from "../text/text-editor";
import { addSections, removeSection } from "../text/text-edits";

interface AddSectionsDialogProps {
  onWriteOwn: () => void;
  onClose: () => void;
}

/** The sections most contracts can do without, and one to write from scratch. */
export function AddSectionsDialog({ onWriteOwn, onClose }: AddSectionsDialogProps) {
  const { t } = useTranslation();
  const { text, edit } = useTextEditor();
  const isAdded = (section: ExtraContractSection) => text.sections.includes(section);
  const toggle = (section: ExtraContractSection) =>
    edit(isAdded(section) ? removeSection(section) : addSections([section]));
  return (
    <SheetDialog
      title={t("contracts.form.more.add")}
      description={t("contracts.form.more.addHelp")}
      onClose={onClose}
      narrow
      footer={
        <>
          <Button
            type="button"
            variant="secondary"
            disabled={EXTRA_CONTRACT_SECTIONS.every(isAdded)}
            onClick={() => edit(addSections(EXTRA_CONTRACT_SECTIONS))}
          >
            {t("contracts.form.more.addAll")}
          </Button>
          <Button type="button" onClick={onClose}>
            {t("contracts.form.more.done")}
          </Button>
        </>
      }
    >
      <ul className="grid gap-2">
        {EXTRA_CONTRACT_SECTIONS.map((section) => (
          <li key={section}>
            <SectionChoice
              icon={isAdded(section) ? Check : Plus}
              title={t(`contracts.paper.sections.${section}`)}
              about={t(`contracts.form.more.about.${section}`)}
              pressed={isAdded(section)}
              onClick={() => toggle(section)}
            />
          </li>
        ))}
        {text.own.length < CONTRACT_OWN_SECTION_LIMIT && (
          <li>
            <SectionChoice
              icon={PenLine}
              title={t("contracts.form.more.writeOwn")}
              about={t("contracts.form.more.writeOwnHelp")}
              onClick={onWriteOwn}
            />
          </li>
        )}
      </ul>
    </SheetDialog>
  );
}

interface SectionChoiceProps {
  icon: LucideIcon;
  title: string;
  about: string;
  pressed?: boolean;
  onClick: () => void;
}

function SectionChoice({ icon: Icon, title, about, pressed, onClick }: SectionChoiceProps) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        "flex w-full items-center gap-3 rounded-xl border border-field-line px-3.5 py-2.5 text-start outline-none hover:bg-nav-hover focus-visible:ring-3 focus-visible:ring-focus/30",
        pressed && "border-success",
      )}
    >
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-bold">{title}</span>
        <span className="block text-[13px] text-ink-muted">{about}</span>
      </span>
      <span
        aria-hidden
        className={cn(
          "grid size-9 shrink-0 place-items-center rounded-full bg-brand-soft text-ink",
          pressed && "bg-success-soft text-success",
        )}
      >
        <Icon className="size-4.5" />
      </span>
    </button>
  );
}
