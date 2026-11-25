import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "./support/fixtures";
import { agencyUrl, sessionFile } from "./support/environment";

/** A one-pixel PNG. */
const PIXEL_PNG =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==";

type Strings = Record<string, Record<string, Record<string, string>>>;
const strings = (lang: string): Strings =>
  JSON.parse(readFileSync(new URL(`../src/locales/${lang}.json`, import.meta.url), "utf8"));

async function expectNoViolations(page: Page) {
  // axe would otherwise measure a toast's colours halfway through its fade-in.
  await page
    .locator("[data-sonner-toaster]")
    .evaluateAll((toasters) =>
      Promise.all(
        toasters.flatMap((el) => el.getAnimations({ subtree: true }).map((a) => a.finished)),
      ),
    );
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
}

/** A project the Director is a member of, made the way the project form makes one. */
async function directorsProject(page: Page, title: string) {
  return page.evaluate(async (title) => {
    const me = await (await fetch("/api/auth/me")).json();
    const options = await (await fetch("/api/projects/form-options")).json();
    const res = await fetch("/api/projects", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        clientId: options.clients[0].id,
        title,
        description: null,
        startDate: "2026-11-01",
        endDate: "2026-12-31",
        status: "active",
        progress: 0,
        managerId: null,
        memberIds: [me.id],
      }),
    });
    return { projectId: (await res.json()).id as string, me: me.name as string };
  }, title);
}

async function deleteProject(page: Page, id: string) {
  await page.evaluate(
    (id) =>
      fetch(`/api/projects/${id}`, {
        method: "DELETE",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ confirm: "DELETE" }),
      }),
    id,
  );
}

/** Two boxes that share no area: the status never sits on top of the name. */
async function expectApart(
  a: import("@playwright/test").Locator,
  b: import("@playwright/test").Locator,
) {
  const [first, second] = [await a.boundingBox(), await b.boundingBox()];
  expect(first && second).toBeTruthy();
  const overlapX =
    Math.min(first!.x + first!.width, second!.x + second!.width) - Math.max(first!.x, second!.x);
  const overlapY =
    Math.min(first!.y + first!.height, second!.y + second!.height) - Math.max(first!.y, second!.y);
  expect(overlapX <= 0 || overlapY <= 0).toBe(true);
}

for (const { lang, subdomain } of [
  { lang: "en", subdomain: "acme" },
  { lang: "ar", subdomain: "beta" },
]) {
  const s = strings(lang);
  const form = s.projects!.phaseForm!;
  const status = s.projects!.assignment!;
  const files = s.projects!.files!;

  test.describe(`The phase form in ${lang === "en" ? "English" : "Arabic"}`, () => {
    test.use({ storageState: sessionFile(subdomain) });

    test("is split by who sees what, and each person sets their own part", async ({
      page,
    }, info) => {
      await page.goto(agencyUrl(subdomain, "/"));
      const tag = `${info.project.name}-${Date.now().toString(36)}`;
      const { projectId, me } = await directorsProject(page, `Form ${tag}`);
      try {
        await page.goto(agencyUrl(subdomain, `/projects/${projectId}/phases/new`));
        await expect(page.getByRole("heading", { level: 2, name: form.clientSees })).toBeVisible();
        await expect(page.getByRole("heading", { level: 2, name: form.teamOnly })).toBeVisible();
        await expect(page.getByRole("tab", { name: new RegExp(form.filesTab!) })).toBeVisible();
        await expectNoViolations(page);

        // Files and pictures show as preview cards, the upload tile last on the same grid.
        await page.getByLabel(files.addClientFiles!).setInputFiles({
          name: "brief.pdf",
          mimeType: "application/pdf",
          buffer: Buffer.from("%PDF-1.7 brief"),
        });
        const removePdf = page.getByRole("button", {
          name: files.removeNamed!.replace("{{name}}", "brief.pdf"),
        });
        await expect(removePdf).toBeVisible();
        const card = page.getByRole("listitem").filter({ has: removePdf });
        const tile = page
          .getByRole("listitem")
          .filter({ has: page.getByLabel(files.addClientFiles!) });
        const [cardBox, tileBox] = [await card.boundingBox(), await tile.boundingBox()];
        expect(Math.abs(cardBox!.y - tileBox!.y)).toBeLessThan(1);
        expect(Math.abs(cardBox!.height - tileBox!.height)).toBeLessThan(1);
        await removePdf.click();
        await expect(
          page.getByText(files.fileRemoved!.replace("{{name}}", "⁨brief.pdf⁩")),
        ).toBeVisible();
        await expect(removePdf).toHaveCount(0);

        await page.getByRole("tab", { name: new RegExp(form.gallery!) }).click();
        await page.getByLabel(files.addGalleryImages!).setInputFiles({
          name: "moodboard.png",
          mimeType: "image/png",
          buffer: Buffer.from(PIXEL_PNG, "base64"),
        });
        const removePng = page.getByRole("button", {
          name: files.removeNamed!.replace("{{name}}", "moodboard.png"),
        });
        await expect(removePng).toBeVisible();
        await expectNoViolations(page);
        await removePng.click();
        await expect(removePng).toHaveCount(0);

        await page.getByLabel(form.title!, { exact: true }).fill(`Wireframes ${tag}`);
        await page.getByRole("combobox", { name: form.addPeople }).click();
        await page.getByRole("option", { name: new RegExp(me) }).click();
        const date = page.getByText(form.date!, { exact: true });
        await expect(date).toBeVisible();
        await page.getByRole("switch", { name: form.publishNow }).click();
        await expect(date).toHaveCount(0);
        await page.getByRole("button", { name: form.publish }).first().click();
        await expect(
          page.getByRole("heading", { level: 1, name: `Wireframes ${tag}` }),
        ).toBeVisible();

        await page.goto(`${page.url()}/edit`);
        const people = page.getByRole("region", { name: form.people });
        const mine = people.getByRole("combobox", { name: status.mine });
        await expect(mine).toBeVisible();
        await mine.click();
        await page.getByRole("option", { name: status.in_progress }).click();
        await expect(page.getByText(status.saved!)).toBeVisible();

        const note = people.getByRole("textbox", {
          name: form.workNoteFor!.replace("{{name}}", me),
        });
        await note.fill("Sketch the main pages");
        await note.blur();
        await expect(page.getByText(form.noteSaved!)).toBeVisible();

        const row = people.getByRole("listitem").first();
        await expectApart(
          row.getByText(me, { exact: true }),
          row.locator("[data-slot=person-status]"),
        );
        await expectNoViolations(page);
      } finally {
        await deleteProject(page, projectId);
      }
    });
  });
}
