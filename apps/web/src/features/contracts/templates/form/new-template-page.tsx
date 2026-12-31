import { useSearch } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/current-locale";
import { contractsApi } from "../../data/contracts-api";
import { emptyStart } from "../../form/draft/contract-draft";
import { startFromStarter } from "../starter-templates";
import { TemplateForm } from "./template-form";
import { TemplatePage, useTemplateSaved } from "./template-page";

/** An empty template, or a copy of a starter to make the agency's own. */
export function NewTemplatePage() {
  const { t } = useTranslation();
  const { from } = useSearch({ from: "/app/documents/contracts/templates/new" });
  const language = useLocale();
  const onSaved = useTemplateSaved();
  const [first] = useState(() => ({
    name: from ? t(`contracts.templates.starters.${from}`) : "",
    ...(from ? startFromStarter(from, language, t) : emptyStart(language)),
  }));
  return (
    <TemplatePage title={t("contracts.templates.new")}>
      <TemplateForm first={first} save={contractsApi.createTemplate} onSaved={onSaved} />
    </TemplatePage>
  );
}
