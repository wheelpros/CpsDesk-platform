import { useTranslation } from "react-i18next";

/** Beside the label of a field that may stay empty. */
export function OptionalTag() {
  const { t } = useTranslation();
  return <span className="text-xs text-ink-muted">{t("reports.form.optional")}</span>;
}
