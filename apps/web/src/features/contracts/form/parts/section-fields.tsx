import { CONTRACT_SECTIONS, type ContractSection } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { ContractField } from "./contract-field";

/** Every input of a section, none folded away. */
export function SectionFields({ section }: { section: ContractSection }) {
  return CONTRACT_SECTIONS[section].fields.map((field) => (
    <ContractField key={field} section={section} field={field} />
  ));
}

/** A step's sections, each under its name. */
export function SectionGroups({ sections }: { sections: readonly ContractSection[] }) {
  const { t } = useTranslation();
  return sections.map((section) => (
    <section
      key={section}
      aria-labelledby={`group-${section}`}
      className="grid gap-5 border-t border-line pt-5 first:border-0 first:pt-0"
    >
      <h3 id={`group-${section}`} className="text-[17px] font-bold">
        {t(`contracts.paper.sections.${section}`)}
      </h3>
      <SectionFields section={section} />
    </section>
  ));
}
