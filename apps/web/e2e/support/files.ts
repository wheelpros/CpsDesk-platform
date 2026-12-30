import ar from "../../src/locales/ar/index";
import en from "../../src/locales/en/index";
import { expect, type Page } from "./fixtures";
import { agencyUrl } from "./environment";
import { fill } from "./portal";

type Copy = typeof en.files;

const PDF = Buffer.from(
  "%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n" +
    "2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n" +
    "3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF",
);

export const LANGUAGES = [
  {
    name: "English",
    subdomain: "acme",
    m: en.files,
    nav: en.nav,
    documents: en.documents,
    shared: en.shared,
    confirm: "DELETE",
  },
  {
    name: "Arabic",
    subdomain: "beta",
    m: ar.files as unknown as Copy,
    nav: ar.nav,
    documents: ar.documents,
    shared: ar.shared,
    confirm: "DELETE",
  },
] as const;

export function fileJourneys({ subdomain, m, nav }: (typeof LANGUAGES)[number]) {
  const director = `director@${subdomain}.test`;
  const manager = `account-manager@${subdomain}.test`;
  const client = `client@${subdomain}.test`;

  const openFiles = async (page: Page) => {
    await page.goto(agencyUrl(subdomain, "/documents"));
    await expect(
      page.getByRole("heading", { level: 1, name: nav.documents, exact: true }),
    ).toBeVisible();
  };
  /** Chooses files and leaves the upload pop-up open. */
  const choose = async (page: Page, files: { name: string; buffer?: Buffer }[]) => {
    const [chooser] = await Promise.all([
      page.waitForEvent("filechooser"),
      page.getByRole("button", { name: m.upload.action, exact: true }).click(),
    ]);
    await chooser.setFiles(
      files.map((file) => ({
        name: file.name,
        mimeType: "application/pdf",
        buffer: file.buffer ?? PDF,
      })),
    );
  };
  const uploadDialog = (page: Page) => page.getByRole("dialog", { name: m.upload.title });
  const upload = async (page: Page) => {
    const dialog = uploadDialog(page);
    await dialog
      .getByRole("button", { name: new RegExp(`^${m.upload.action}`) })
      .last()
      .click();
    await expect(dialog).toBeHidden();
  };
  const search = async (page: Page, text: string) => page.getByRole("searchbox").first().fill(text);
  const card = (page: Page, file: string) =>
    page
      .getByRole("listitem")
      .filter({ has: page.getByRole("button", { name: fill(m.open, { name: file }) }) });
  /** The client account of the demo client, as the Director's browser knows it. */
  const demoClient = (page: Page) =>
    page.evaluate(
      async (email) =>
        (await (await fetch(`/api/clients?search=${encodeURIComponent(email)}`)).json())
          .items[0] as {
          id: string;
          name: string;
        },
      client,
    );
  const pickClient = async (page: Page, clientName: string) => {
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("combobox", { name: m.audience.clients }).click();
    await page.getByRole("option", { name: clientName }).first().click();
    await page.keyboard.press("Escape");
    await expect(
      dialog.getByRole("button", { name: fill(m.audience.remove, { name: clientName }) }),
    ).toBeVisible();
  };

  return {
    director,
    manager,
    client,
    openFiles,
    choose,
    uploadDialog,
    upload,
    search,
    card,
    demoClient,
    pickClient,
  };
}
