import { useTranslation } from "react-i18next";

/** A contract by its title, or as untitled until it has one. */
export function useContractTitle() {
  const { t } = useTranslation();
  return ({ title }: { title: string }) => title.trim() || t("contracts.untitled");
}
