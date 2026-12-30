import type { Locale, SaveContractTemplate } from "@cpsdesk/contracts";
import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { FormAlert } from "@/shared/ui/form-alert";
import { FormBar } from "@/shared/ui/form-bar";
import { FormCard } from "@/shared/ui/form-steps/form-card";
import { LeaveDialog } from "@/shared/ui/leave-dialog";
import { useUnsavedWork } from "@/shared/ui/use-unsaved-work";
import { contractProblem } from "../../actions/contract-problem";
import { CloseLink } from "../../form/close-link";
import { TextEditorProvider } from "../../form/text/text-editor";
import type { TextEdit } from "../../form/text/text-edits";
import { LanguageField } from "../../form/parts/basics/language-field";
import { SectionFields } from "../../form/parts/section-fields";
import { TypeField } from "../../form/parts/basics/type-field";
import { MoreQuestion } from "../../form/questions/more-question";
import { RevisionsQuestion } from "../../form/questions/revisions-question";
import { moveWording } from "../../wording/move-wording";
import { TemplateNameField } from "./template-name-field";

interface TemplateFormProps {
  first: SaveContractTemplate;
  /** Answers once it is saved. */
  save: (template: SaveContractTemplate) => Promise<unknown>;
  onSaved: () => void;
  /** Beside Close, such as deleting it. */
  aside?: ReactNode;
}

const BASIC_SECTIONS = [
  "introduction",
  "purpose",
  "scope",
  "obligations",
  "payment",
  "duration",
  "delivery",
] as const;

/** The wording a contract can start from. Any part can stay empty, to be asked each time. */
export function TemplateForm({ first, save, onSaved, aside }: TemplateFormProps) {
  const { t, i18n } = useTranslation();
  const [template, setTemplate] = useState(first);
  const [isChecked, setChecked] = useState(false);
  const [isSaving, setSaving] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const work = useUnsavedWork(template !== first);
  const change = (next: Partial<SaveContractTemplate>) =>
    setTemplate((current) => ({ ...current, ...next }));
  const editText = (edit: TextEdit) =>
    setTemplate((current) => ({ ...current, text: edit(current.text) }));
  /** Ready-made texts follow the template to its new language. */
  async function changeLanguage(language: Locale) {
    change({ language });
    editText(await moveWording(i18n, template.language, language));
  }
  const hasNoName = !template.name.trim();

  async function submit() {
    setChecked(true);
    if (hasNoName || isSaving) return;
    setSaving(true);
    try {
      await save(template);
      work.release();
      onSaved();
    } catch (reason) {
      setError(reason);
      setSaving(false);
    }
  }

  return (
    <TextEditorProvider value={{ text: template.text, edit: editText, marked: [] }}>
      <form
        noValidate
        className="grid max-w-205 gap-5 pb-24 tablet:pb-0"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <FormCard id="template-about" title={t("contracts.page.details")}>
          <TemplateNameField
            value={template.name}
            onChange={(name) => change({ name })}
            isMissing={isChecked && hasNoName}
          />
          <LanguageField value={template.language} onChange={(next) => void changeLanguage(next)} />
          <TypeField value={template.type} onChange={(type) => change({ type })} />
        </FormCard>
        {BASIC_SECTIONS.map((section) => (
          <FormCard
            key={section}
            id={`template-${section}`}
            title={t(`contracts.paper.sections.${section}`)}
          >
            <SectionFields section={section} />
          </FormCard>
        ))}
        <FormCard id="template-revisions" title={t("contracts.paper.sections.revisions")}>
          <RevisionsQuestion language={template.language} />
        </FormCard>
        <MoreQuestion />
        {Boolean(error) && <FormAlert>{contractProblem(error, t)}</FormAlert>}
        <FormBar
          start={
            <>
              <CloseLink />
              {aside}
            </>
          }
        >
          <Button type="submit" disabled={isSaving} aria-busy={isSaving}>
            {t("contracts.templates.save")}
          </Button>
        </FormBar>
        <LeaveDialog when={work.isUnsaved} />
      </form>
    </TextEditorProvider>
  );
}
