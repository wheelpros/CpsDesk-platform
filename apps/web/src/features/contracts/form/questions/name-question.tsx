import type { Locale } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { moveWording } from "../../wording/move-wording";
import { useContractForm } from "../draft/contract-form-context";
import { FormPart, isMarkedIn } from "../parts/form-part";
import { LanguageField } from "../parts/basics/language-field";
import { SectionFields } from "../parts/section-fields";
import { TitleField } from "../parts/basics/title-field";
import { TypeField } from "../parts/basics/type-field";

/** What the contract is called, what it is written in, and what kind it is. */
export function NameQuestion() {
  const { i18n } = useTranslation();
  const { draft, edit, marked } = useContractForm();
  const { title, type, language } = draft;

  /** Ready-made texts follow the contract to its new language. */
  async function changeLanguage(next: Locale) {
    edit((current) => ({ ...current, language: next }));
    const move = await moveWording(i18n, language, next);
    edit((current) => ({ ...current, text: move(current.text) }));
  }

  return (
    <>
      <FormPart part="title">
        <TitleField
          value={title}
          onChange={(value) => edit((current) => ({ ...current, title: value }))}
          isMissing={isMarkedIn(marked, "title")}
        />
      </FormPart>
      <LanguageField value={language} onChange={(next) => void changeLanguage(next)} />
      <FormPart part="type">
        <TypeField
          value={type}
          onChange={(next) => edit((current) => ({ ...current, type: next }))}
        />
      </FormPart>
      <SectionFields section="introduction" />
    </>
  );
}
