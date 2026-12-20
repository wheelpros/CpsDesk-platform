import type { Browser } from "@playwright/test";
import ar from "../../src/locales/ar/index";
import en from "../../src/locales/en/index";
import { browseLikeAgencyVisitors } from "../support/environment";
import { expect, slideshowIntro, type Page } from "../support/fixtures";
import { signIn } from "../support/forms";

export type Copy = typeof en.messages;

/** Each language's demo agency and the people in it who use Messages. */
export const LANGUAGES = [
  {
    name: "English",
    subdomain: "acme",
    m: en.messages,
    viewClient: en.clients.viewClient,
    director: "Acme Director",
    manager: "Sara Account Manager",
    client: "Northwind Trading",
    owner: "Northwind Owner",
  },
  {
    name: "Arabic",
    subdomain: "beta",
    m: ar.messages as Copy,
    viewClient: ar.clients.viewClient,
    director: "مدير بيتا",
    manager: "مديرة الحسابات",
    client: "مطاعم الواحة",
    owner: "صاحب مطاعم الواحة",
  },
] as const;

export type Language = (typeof LANGUAGES)[number];

export const emailOf = (role: string, { subdomain }: Language) => `${role}@${subdomain}.test`;

/** Give every participant the same phone login and language handling as the first page. */
export async function participantPage(browser: Browser, like: Page) {
  const context = await browser.newContext({ viewport: like.viewportSize() });
  await browseLikeAgencyVisitors(context);
  const page = await context.newPage();
  await page.addLocatorHandler(slideshowIntro(page), (intro) => intro.click());
  return page;
}

export async function secondPerson(browser: Browser, language: Language, role: string, like: Page) {
  const page = await participantPage(browser, like);
  await signIn(page, language.subdomain, emailOf(role, language));
  return page;
}

/** Starts or reopens a chat from New chat. */
export async function openChatWith(page: Page, m: Copy, name: string) {
  await page.getByRole("button", { name: m.newChat }).click();
  await page.getByPlaceholder(m.searchPeople).fill(name);
  await page
    .getByRole("option", { name: new RegExp(name) })
    .filter({ hasText: name })
    .first()
    .click();
  await expect(page.getByRole("textbox", { name: m.typeMessage })).toBeVisible();
}

/** Opens a chat from the list. */
export async function openChatRow(page: Page, name: string) {
  await page
    .getByRole("button", { name: new RegExp(name) })
    .first()
    .click();
}

/** A message in the open chat, not its preview in the list. */
export const inThread = (page: Page, m: Copy, text: string) =>
  page.getByRole("log", { name: m.conversation }).getByText(text, { exact: true });

export async function sendMessage(page: Page, m: Copy, text: string) {
  await page.getByRole("textbox", { name: m.typeMessage }).fill(text);
  await page.getByRole("button", { name: m.send, exact: true }).click();
  await expect(inThread(page, m, text)).toBeVisible();
}
