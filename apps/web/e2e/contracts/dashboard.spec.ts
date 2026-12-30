import { agencyUrl } from "../support/environment";
import { expect, test, type Page } from "../support/fixtures";
import { expectFits, signIn, unique } from "../support/portal";
import { journeysIn, LANGUAGES, PDF } from "./support";

/** A contract both sides signed on paper, with ten days left. */
async function uploadPaper(wanted: { title: string; client: string; pdf: string }) {
  const found = await fetch(`/api/contracts/clients?q=${encodeURIComponent(wanted.client)}`);
  const { items } = await found.json();
  const dayFromNow = (days: number) =>
    new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
  const options = {
    source: "paper",
    clientId: items[0].id,
    title: wanted.title,
    type: "service",
    language: "en",
    startsOn: dayFromNow(-90),
    endsOn: dayFromNow(10),
  };
  const body = new FormData();
  body.append("options", JSON.stringify(options));
  body.append("file", new File([wanted.pdf], "signed.pdf", { type: "application/pdf" }));
  const response = await fetch("/api/contracts/upload", { method: "POST", body });
  if (!response.ok) throw new Error(await response.text());
}

for (const language of LANGUAGES) {
  const { name, subdomain, m } = language;
  const { client, director, sent } = journeysIn(language);
  const notice = (page: Page, title: string) =>
    page.getByRole("region", { name: title, exact: true });
  const openDashboard = (page: Page) => page.goto(agencyUrl(subdomain, "/"));

  test.describe(`Contracts on the dashboard in ${name}`, () => {
    test("the client finds what to sign there, and the team what ends soon", async ({ page }) => {
      await signIn(page, subdomain, director);
      await sent(page, unique("Dashboard"));
      const pdf = PDF.buffer.toString();
      await page.evaluate(uploadPaper, { title: unique("Ending"), client, pdf });
      await openDashboard(page);
      const ending = notice(page, m.notices.endingTitle);
      await expect(ending).toBeVisible();
      await expectFits(page);
      await ending.getByRole("link").click();
      await expect(page).toHaveURL(/\/documents/);

      await signIn(page, subdomain, client);
      await openDashboard(page);
      const toSign = notice(page, m.toSign.title);
      await expect(toSign).toBeVisible();
      await expect(notice(page, m.notices.endingTitle)).toHaveCount(0);
      await expectFits(page);
      await toSign.getByRole("link").click();
      await expect(page).toHaveURL(/\/documents/);
      await expect(page.getByText(m.toSign.title).first()).toBeVisible();
    });
  });
}
