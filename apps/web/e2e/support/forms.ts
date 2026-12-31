import ar from "../../src/locales/ar/index";
import en from "../../src/locales/en/index";
import { expect, type Page } from "./fixtures";
import { agencyUrl } from "./environment";
import { fill } from "./portal";
export { expectFits, expectNoSideScroll, fill, isPhone, signIn, unique } from "./portal";

export type Copy = typeof en.forms;

export const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);

export const question = (prompt: string, input: Record<string, unknown> = {}) => ({
  id: null,
  type: "text",
  prompt,
  required: true,
  options: [],
  single: false,
  ...input,
});

export const checklist = (prompt: string, options: string[], input: Record<string, unknown> = {}) =>
  question(prompt, { type: "checklist", options, ...input });

/** Sends a form through the API as whoever is signed in, for journeys that start after that. */
export const sendForm = (page: Page, title: string, sections: unknown[]) =>
  page.evaluate(
    async ({ title, sections }) => {
      const { items } = await (await fetch("/api/forms/clients")).json();
      const response = await fetch("/api/forms", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ clientId: items[0].id, title, description: null, sections }),
      });
      if (!response.ok) throw new Error(await response.text());
      return (await response.json()) as { id: string; client: { id: string; name: string } };
    },
    { title, sections },
  );

/** An admin builds forms only for clients whose team they are on; the demo's may not be on any. */
export const putAdminsOnTeams = (page: Page) =>
  page.evaluate(async () => {
    const { items } = await (await fetch("/api/forms/clients")).json();
    for (const { id } of items) {
      const team = await (await fetch(`/api/clients/${id}/staff`)).json();
      for (const { role, candidates } of team.columns) {
        if (role !== "admin") continue;
        for (const candidate of candidates) {
          await fetch(`/api/clients/${id}/staff`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ userId: candidate.id }),
          });
        }
      }
    }
  });

export const LANGUAGES = [
  {
    name: "English",
    subdomain: "acme",
    m: en.forms,
    shared: en.shared,
    filtersLabel: en.shared.filters.label,
  },
  {
    name: "Arabic",
    subdomain: "beta",
    m: ar.forms as unknown as Copy,
    shared: ar.shared,
    filtersLabel: ar.shared.filters.label,
  },
] as const;

/** The people and the steps every forms journey shares, in one language. */
export function journeysIn({ subdomain, m }: (typeof LANGUAGES)[number]) {
  const manager = `account-manager@${subdomain}.test`;
  const admin = `admin@${subdomain}.test`;
  const client = `client@${subdomain}.test`;
  const openForms = async (page: Page) => {
    await page.goto(agencyUrl(subdomain, "/forms"));
    await expect(page.getByRole("heading", { level: 1, name: m.title })).toBeVisible();
  };
  const find = async (page: Page, title: string) => {
    await page.getByRole("searchbox").fill(title);
    await expect(card(page, title)).toBeVisible();
  };
  const card = (page: Page, title: string) =>
    page
      .getByRole("listitem")
      .or(page.getByRole("row"))
      .getByRole("button")
      .filter({ hasText: title });
  /** Opens the three dots of a form in the list. */
  const openMenu = (page: Page, title: string) =>
    page
      .getByRole("button", { name: fill(m.actionsFor, { title: `\u2068${title}\u2069` }) })
      .click();
  const button = (page: Page, label: string) =>
    page.getByRole("button", { name: label, exact: true });
  const answer = (page: Page, id: string) => page.goto(agencyUrl(subdomain, `/forms/${id}/answer`));

  return { manager, admin, client, openForms, find, card, openMenu, button, answer };
}
