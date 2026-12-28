import { useQueryClient, type QueryClient } from "@tanstack/react-query";
import type { i18n as I18n } from "i18next";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";

/** Loads every answer again after each language change; returns the way to stop. */
export function reloadOnLanguageChange(i18n: I18n, queryClient: QueryClient): () => void {
  const reload = () => void queryClient.invalidateQueries();
  i18n.on("languageChanged", reload);
  return () => i18n.off("languageChanged", reload);
}

/** A demo site answers in the reading language, so a new language loads what is on screen again. */
export function useReloadOnLanguageChange() {
  const queryClient = useQueryClient();
  const { i18n } = useTranslation();
  useEffect(() => reloadOnLanguageChange(i18n, queryClient), [i18n, queryClient]);
}
