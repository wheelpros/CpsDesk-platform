import type { ContractDetail, ContractField } from "@cpsdesk/contracts";
import ar from "../../src/locales/ar/index";
import en from "../../src/locales/en/index";
import { agencyUrl } from "../support/environment";
import { expect, type Page } from "../support/fixtures";
import { fill } from "../support/portal";

type Copy = typeof en.contracts;

export const LANGUAGES = [
  {
    name: "English",
    subdomain: "acme",
    m: en.contracts,
    documents: en.documents,
    shared: en.shared,
    nav: en.nav,
  },
  {
    name: "Arabic",
    subdomain: "beta",
    m: ar.contracts as unknown as Copy,
    documents: ar.documents as unknown as typeof en.documents,
    shared: ar.shared as unknown as typeof en.shared,
    nav: ar.nav as unknown as typeof en.nav,
  },
] as const;

export const PDF = {
  name: "contract.pdf",
  mimeType: "application/pdf",
  buffer: Buffer.from(
    "%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n" +
      "2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n" +
      "3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF",
  ),
};

/** Every part a contract can't be sent without, once it has revision rounds. */
const REQUIRED: Partial<Record<ContractField, string>> = {
  purpose: "A new website",
  scopeIncluded: "Design\nBuild",
  obligationFirst: "Deliver on time",
  price: "SAR 48,000",
  schedule: "Half now, half on delivery",
  milestones: "Design in March, launch in June",
  revisionCount: "3 rounds",
};

/** The people and the steps every contract journey shares, in one language. */
export function journeysIn({ subdomain, m, documents }: (typeof LANGUAGES)[number]) {
  const client = `client@${subdomain}.test`;
  const director = `director@${subdomain}.test`;
  const manager = `account-manager@${subdomain}.test`;

  const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
  const field = (page: Page, name: string) => page.getByRole("textbox", { name, exact: true });
  const part = (page: Page, key: ContractField) => field(page, m.paper.fields[key]);
  const card = (page: Page, title: string) =>
    page
      .getByRole("list", { name: documents.tabs.contracts, exact: true })
      .getByRole("listitem")
      .filter({ has: page.getByRole("link", { name: title }) });

  return {
    client,
    director,
    manager,
    button,
    field,
    part,
    card,
    openContracts: (page: Page) => page.goto(agencyUrl(subdomain, "/documents?tab=contracts")),
    openContract: async (page: Page, { id, title }: { id: string; title: string }) => {
      await page.goto(agencyUrl(subdomain, `/documents/contracts/${id}`));
      await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
    },
    find: async (page: Page, title: string) => {
      await page.getByRole("searchbox").first().fill(title);
      await expect(card(page, title)).toBeVisible();
    },
    /** Finds the demo client by its email, as there may be many clients. */
    pickClient: async (page: Page) => {
      await page.getByRole("combobox", { name: m.client.label }).click();
      await page.getByPlaceholder(m.client.search).fill(client);
      const found = page.getByRole("option");
      await expect(found).toHaveCount(1);
      await found.click();
    },
    pickToday: async (page: Page, label: string) => {
      await page.getByRole("button", { name: label }).click();
      await page.locator("[data-today] button").click();
    },
    expectStep: (page: Page, step: keyof Copy["form"]["steps"]) =>
      expect(
        page.getByRole("heading", { level: 2, name: m.form.steps[step].question }),
      ).toBeVisible(),
    /** Types the name, agrees and signs, as the client. */
    sign: async (page: Page, name: string) => {
      await field(page, m.sign.fullName).fill(name);
      await field(page, m.sign.jobTitle).fill("Owner");
      await page.getByRole("checkbox", { name: m.sign.agree }).check();
      await button(page, m.sign.submit).click();
    },
    menuOf: (page: Page, title: string) =>
      page.getByRole("button", { name: fill(m.menu.label, { title: `\u2068${title}\u2069` }) }),
    /** A contract with the demo client, made as whoever is signed in: ready to send, but for `missing`. */
    draft: (page: Page, title: string, missing: readonly ContractField[] = []) =>
      page.evaluate(makeDraft, {
        title,
        client,
        fields: { ...REQUIRED, ...Object.fromEntries(missing.map((part) => [part, ""])) },
      }),
    /** The same, sent and signed by the person signed in. */
    sent: async (page: Page, title: string) =>
      page.evaluate(sendDraft, await page.evaluate(makeDraft, { title, client, fields: REQUIRED })),
  };
}

async function makeDraft(wanted: { title: string; client: string; fields: object }) {
  const read = async (url: string) => (await fetch(url)).json();
  const { items } = await read(`/api/contracts/clients?q=${encodeURIComponent(wanted.client)}`);
  const clientId = items[0].id;
  const { firstParty, secondParty } = await read(`/api/contracts/clients/${clientId}/parties`);
  const dayFromNow = (days: number) =>
    new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
  const response = await fetch("/api/contracts", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      clientId,
      title: wanted.title,
      type: "project",
      language: document.documentElement.lang,
      startsOn: dayFromNow(1),
      endsOn: dayFromNow(180),
      firstParty,
      secondParty,
      text: { fields: wanted.fields, sections: ["revisions"], own: [] },
    }),
  });
  if (!response.ok) throw new Error(await response.text());
  return (await response.json()) as ContractDetail;
}

async function sendDraft({ id, version }: ContractDetail) {
  const read = async (url: string) => (await fetch(url)).json();
  const me = await read("/api/auth/me");
  const signers = await read(`/api/contracts/${id}/signers`);
  const response = await fetch(`/api/contracts/${id}/send`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      version,
      staffSignerId: me.id,
      clientSignerId: signers.client[0].id,
      message: null,
      reminderDays: 30,
      jobTitle: "Director",
    }),
  });
  if (!response.ok) throw new Error(await response.text());
  return (await response.json()) as ContractDetail;
}
