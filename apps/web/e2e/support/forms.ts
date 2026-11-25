import AxeBuilder from "@axe-core/playwright";
import type { TestInfo } from "@playwright/test";
import ar from "../../src/locales/ar.json" with { type: "json" };
import en from "../../src/locales/en.json" with { type: "json" };
import { expect, type Page } from "./fixtures";
import { agencyUrl, DEMO_PASSWORD } from "./environment";

export type Copy = typeof en.forms;

export const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);

export async function expectNoViolations(page: Page) {
  // Colours are only right once fades are over. Endless ones (skeletons) are left out, and
  // a toast that leaves meanwhile cancels its own animation.
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((a) => a.effect?.getComputedTiming().endTime !== Infinity)
        .map((a) => a.finished.catch(() => undefined)),
    ),
  );
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(
    results.violations.map(
      (v) => `${v.id}: ${v.nodes.map((n) => `${n.target} ${n.failureSummary}`).join(" | ")}`,
    ),
  ).toEqual([]);
}

export async function expectNoSideScroll(page: Page) {
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(wide).toBeLessThanOrEqual(0);
}

export const expectFits = async (page: Page) => {
  await expectNoViolations(page);
  await expectNoSideScroll(page);
};

export async function signIn(page: Page, subdomain: string, email: string) {
  await page.context().clearCookies();
  await page.goto(agencyUrl(subdomain, "/sign-in"));
  await page.locator("input[type=email]").fill(email);
  await page.locator("input[type=password]").fill(DEMO_PASSWORD);
  await page.locator("button[type=submit]").click();
  await expect(page).not.toHaveURL(/sign-in/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
}

export const isPhone = (info: TestInfo) => info.project.name === "phone";

/** A unique name per run, so the desktop and phone runs never meet. */
export const unique = (label: string) =>
  `${label} ${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`;

export const fill = (text: string, values: Record<string, string | number>) =>
  text.replace(/\{\{(\w+)\}\}/g, (_, key: string) => String(values[key] ?? ""));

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
    twoLeft: fill(en.forms.fix.count_other, { count: 2 }),
  },
  {
    name: "Arabic",
    subdomain: "beta",
    m: ar.forms as unknown as Copy,
    shared: ar.shared,
    twoLeft: ar.forms.fix.count_two,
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
    page.getByRole("listitem").getByRole("button").filter({ hasText: title });
  const button = (page: Page, label: string) =>
    page.getByRole("button", { name: label, exact: true });
  const answer = (page: Page, id: string) => page.goto(agencyUrl(subdomain, `/forms/${id}/answer`));

  return { manager, admin, client, openForms, find, card, button, answer };
}
