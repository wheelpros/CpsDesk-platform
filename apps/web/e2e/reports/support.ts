import ar from "../../src/locales/ar/index";
import en from "../../src/locales/en/index";
import { agencyUrl } from "../support/environment";
import { fill } from "../support/forms";
import { expect, type Page } from "../support/fixtures";

export type Copy = typeof en.reports;

export const LANGUAGES = [
  { name: "English", subdomain: "acme", m: en.reports, shared: en.shared },
  {
    name: "Arabic",
    subdomain: "beta",
    m: ar.reports as unknown as Copy,
    shared: ar.shared as unknown as typeof en.shared,
  },
] as const;

/** The steps every report journey shares, in one language. */
export function journeysIn({ subdomain, m, shared }: (typeof LANGUAGES)[number]) {
  const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
  /** By role, which leaves out the fields of closed activities. */
  const field = (page: Page, name: string) => page.getByRole("textbox", { name, exact: true });
  const activity = (page: Page, name: string) =>
    page.getByRole("listitem").getByRole("button", { expanded: false }).filter({ hasText: name });

  return {
    button,
    field,
    activity,
    next: (page: Page) => button(page, shared.steps.next).click(),
    open: (page: Page, path = "") => page.goto(agencyUrl(subdomain, `/activity-reports${path}`)),
    /** Picks the demo person whose role this is, by the name the agency knows them by. */
    async pickPerson(page: Page, picker: string, role: string) {
      const people = await page.evaluate(async () => {
        const options = await (await fetch("/api/activity-reports/options")).json();
        return [...options.people, ...options.reviewers] as { name: string; role: string }[];
      });
      const person = people.find((choice) => choice.role === role)!;
      await page.getByRole("combobox", { name: picker }).click();
      await page.getByRole("option").filter({ hasText: person.name }).click();
      await expect(button(page, fill(m.form.removePerson, { name: person.name }))).toBeVisible();
      return person.name;
    },
    async chooseStatus(page: Page, status: string) {
      await page.getByRole("combobox", { name: m.activity.status }).click();
      await page.getByRole("option", { name: status, exact: true }).click();
    },
  };
}
