import type { APIRequestContext } from "@playwright/test";
import type { CreateDemoLink, DemoLink, MadeDemoLink } from "@cpsdesk/contracts";
import ar from "../../src/locales/ar/demo.json" with { type: "json" };
import en from "../../src/locales/en/demo.json" with { type: "json" };
import { agencyUrl } from "../support/environment";
import { unique } from "../support/portal";
import { callServer } from "../support/server-to-server";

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

/** What the sales desk's server asks of the demo site. */
const asDesk = <T>(request: APIRequestContext, method: string, path = "", body?: object) =>
  callServer<T>(request, "demo site", method, demoUrl(`/api/demo/links${path}`), body);

export const makeLink = (request: APIRequestContext, values: Partial<CreateDemoLink> = {}) =>
  asDesk<MadeDemoLink>(request, "POST", "", {
    visitorName: "Lina Haddad",
    company: unique("Haddad"),
    businessType: "marketing_agency",
    days: 7,
    ...values,
  });

export const stopLink = (request: APIRequestContext, { id }: DemoLink) =>
  asDesk<DemoLink>(request, "POST", `/${id}/stop`);

/** Frees its place: only so many demos can be open at once. */
export const deleteLink = (request: APIRequestContext, { id }: DemoLink) =>
  asDesk<null>(request, "DELETE", `/${id}`);
