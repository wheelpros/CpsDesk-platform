import type { DbLocale } from "../schema";
import { demoTranslations } from "./data/translations";
import type { DemoText } from "./demo-text-type";
import { showcaseTexts } from "./showcase";

const byAnyForm = new Map<string, DemoText>(
  [...demoTranslations, ...showcaseTexts].flatMap((entry) =>
    Object.values(entry).map((form) => [form, entry] as const),
  ),
);

/** Whether a value is one the seed wrote, whatever language it is in. */
export const isSampleText = (value: string) => byAnyForm.has(value);

/** A seeded sample value in the given language; anything else comes back as it is. */
export function demoTextIn(value: string, language: DbLocale): string {
  return byAnyForm.get(value)?.[language] ?? value;
}
