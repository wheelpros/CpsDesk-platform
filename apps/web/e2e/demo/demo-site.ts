import type { Browser } from "@playwright/test";
import type { CreateDemoLink, DemoLink, MadeDemoLink } from "@cpsdesk/contracts";
import ar from "../../src/locales/ar/demo.json" with { type: "json" };
import en from "../../src/locales/en/demo.json" with { type: "json" };
import { api } from "../settings/settings-pages";
import { agencyUrl, sessionFile } from "../support/environment";
import type { Page } from "../support/fixtures";
import { unique } from "../support/portal";

/** The agency that plays the main demo on the demo site; see playwright.config.ts. */
export const MAIN_DEMO = "acme";

/** Every demo journey runs in both languages: they are the browser's, as a visitor's would be. */
export const LANGUAGES = [
  { language: "en", locale: "en-GB", text: { ...en.demo, sevenDaysLeft: en.demo.daysLeft_other } },
  { language: "ar", locale: "ar-EG", text: { ...ar.demo, sevenDaysLeft: ar.demo.daysLeft_few } },
] as const;

export function demoUrl(path = "/") {
  const url = new URL(agencyUrl(MAIN_DEMO, path));
  url.port = String(Number(url.port) + 20);
  return url.href;
}

/** The main demo's Director, on a page of their own. */
export async function directorPage(browser: Browser, use: object): Promise<Page> {
  const context = await browser.newContext({ ...use, storageState: sessionFile(MAIN_DEMO) });
  const page = await context.newPage();
  await page.goto(demoUrl());
  return page;
}

export function makeLink(director: Page, values: Partial<CreateDemoLink> = {}) {
  return api<MadeDemoLink>(director, "POST", "/demo/links", {
    visitorName: "Lina Haddad",
    company: unique("Haddad"),
    email: "lina@haddad.example",
    businessType: "marketing_agency",
    days: 7,
    ...values,
  });
}

export const stopLink = (director: Page, { id }: DemoLink) =>
  api<DemoLink>(director, "POST", `/demo/links/${id}/stop`);

/** Frees its place: only so many demos can be open at once. */
export const deleteLink = (director: Page, { id }: DemoLink) =>
  api<null>(director, "DELETE", `/demo/links/${id}`);
