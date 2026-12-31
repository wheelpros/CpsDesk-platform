import type { Locale } from "@cpsdesk/contracts";
import type { i18n as I18n } from "i18next";
import { loadTexts } from "@/shared/i18n/load-texts";
import type { TextEdit } from "../form/text/text-edits";
import { inLanguage } from "./standard-wording";

/** Takes ready-made texts along to a contract's new language, once both languages are here. */
export async function moveWording(i18n: I18n, from: Locale, to: Locale): Promise<TextEdit> {
  try {
    await Promise.all([loadTexts(from), loadTexts(to)]);
  } catch {
    // Without the texts there is nothing to swap them for, so the wording stays as it is.
    return (text) => text;
  }
  return (text) => inLanguage(text, i18n.getFixedT(from), i18n.getFixedT(to));
}
