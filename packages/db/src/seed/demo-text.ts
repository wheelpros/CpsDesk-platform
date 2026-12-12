import { demoTranslations } from "./data/demo-translations";

export type DemoLanguage = keyof (typeof demoTranslations)[number];

const byEitherForm = new Map(
  demoTranslations.flatMap((entry) => [
    [entry.ar, entry],
    [entry.en, entry],
  ]),
);

/** A seeded sample value in the given language; anything else comes back as it is. */
export function demoTextIn(value: string, language: DemoLanguage): string {
  return byEitherForm.get(value)?.[language] ?? value;
}
