import type { Locator, Page } from "@playwright/test";

const chooseFor = {
  en: /^Choose areas for .?Claude.?$/,
  ar: /^اختيار المجالات لتطبيق .?Claude.?$/,
};
const what = { en: /^What .?Claude.? can do$/, ar: /Claude.? فعله$/ };
const search = { en: "Search areas", ar: "البحث في المجالات" };

/** Opens Claude's area panel from the Connected apps settings. */
export async function openClaudeAreas(page: Page, lang: "en" | "ar") {
  await page.getByRole("button", { name: chooseFor[lang] }).click();
  return page.getByRole("dialog", { name: what[lang] });
}

/** Finds one area by searching for it, which opens the group that holds it. */
export async function findArea(panel: Locator, lang: "en" | "ar", name: string) {
  await panel.getByRole("searchbox", { name: search[lang] }).fill(name);
  return panel.getByRole("checkbox", { name, exact: true });
}

export const choose = (lang: "en" | "ar") => chooseFor[lang];

export const summary = (lang: "en" | "ar", kind: "staff" | "client", total: number, allowed = 0) =>
  lang === "en"
    ? `${kind === "staff" ? "Staff" : "Client"} areas: ${allowed} of ${total}`
    : `مجالات ${kind === "staff" ? "الموظفين" : "العملاء"}: ${allowed} من ${total}`;
