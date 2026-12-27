/* A post's pictures take the chosen shape, on its form and on its page. */
import type { Page, TestInfo } from "@playwright/test";
import ar from "../src/locales/ar/index";
import en from "../src/locales/en/index";
import { pngFile } from "./support/client-pages";
import { agencyUrl } from "./support/environment";
import { expect, test } from "./support/fixtures";
import { expectFits, isPhone, signIn, unique } from "./support/portal";

type Copy = typeof en.content;

const AGENCIES = [
  {
    name: "English",
    subdomain: "acme",
    m: en.content,
    form: en.workForm,
    files: en.projects.files,
  },
  {
    name: "Arabic",
    subdomain: "beta",
    m: ar.content as Copy,
    form: ar.workForm,
    files: ar.projects.files,
  },
] as const;

const SHAPES = [
  { shape: "story", ratio: 9 / 16, beside: true },
  { shape: "landscape", ratio: 16 / 9, beside: false },
] as const;

const PDF = {
  name: "brief.pdf",
  mimeType: "application/pdf",
  buffer: Buffer.from("%PDF-1.4\n%%EOF"),
};

type Files = (typeof AGENCIES)[number]["files"];

/** The shape and words come first, then images in the post's shape with the files beside or under them. */
async function expectFormOrder(
  page: Page,
  info: TestInfo,
  { files, shapeName, ratio }: { files: Files; shapeName: string; ratio: number },
) {
  const boxOf = async (label: string) =>
    (await page
      .getByLabel(label, { exact: true })
      .first()
      .locator("xpath=ancestor::ul")
      .boundingBox())!;
  const images = await boxOf(files.addImages);
  const documents = await boxOf(files.addClientFiles);
  const words = (await page.locator("[contenteditable=true]").first().boundingBox())!;
  const shape = (await page.getByRole("button", { name: shapeName, exact: true }).boundingBox())!;
  expect(shape.y + shape.height).toBeLessThan(words.y);
  expect(words.y + words.height).toBeLessThan(images.y);
  if (isPhone(info)) expect(documents.y).toBeGreaterThan(images.y + images.height);
  else expect(documents.y).toBeCloseTo(images.y, 0);

  const picture = page.locator("li img").first().locator("..");
  await expect(picture).toBeVisible();
  const tile = (await picture.boundingBox())!;
  expect(tile.width / tile.height).toBeCloseTo(ratio, 1);
  await expectFits(page);
}

for (const { name, subdomain, m, form, files } of AGENCIES) {
  for (const { shape, ratio, beside } of SHAPES) {
    test(`a ${shape} post in ${name} is laid out by its shape`, async ({ page }, info) => {
      const caption = unique("Words of the post");
      await signIn(page, subdomain, `director@${subdomain}.test`);
      await page.goto(agencyUrl(subdomain, "/content/new"));
      await page.getByRole("combobox", { name: m.form.client }).click();
      await page.getByRole("option", { name: m.form.publicClient }).click();
      await page.getByLabel(m.form.title, { exact: true }).fill(unique("Shaped"));
      await page.getByRole("button", { name: m.shape[shape], exact: true }).click();
      await page
        .getByLabel(files.addImages, { exact: true })
        .first()
        .setInputFiles(await pngFile(page));
      await page.getByLabel(files.addClientFiles, { exact: true }).setInputFiles(PDF);
      await page.getByRole("textbox", { name: m.form.caption }).fill(caption);
      await expectFormOrder(page, info, { files, shapeName: m.shape[shape], ratio });
      await page.getByRole("button", { name: form.saveDraft, exact: true }).click();

      await expect(page).toHaveURL(/\/content\/[0-9a-f-]{36}$/);
      const post = page.getByRole("region", { name: m.details.tabs.post, exact: true });
      const preview = post.getByRole("button").filter({ has: page.locator("img") });
      await expect(preview).toBeVisible();
      const picture = (await preview.boundingBox())!;
      const words = (await post.getByText(caption).boundingBox())!;
      expect(picture.width / picture.height).toBeCloseTo(ratio, 1);
      const isBeside = words.y < picture.y + picture.height;
      expect(isBeside).toBe(beside && !isPhone(info));
      await expectFits(page);

      await page.goto(page.url() + "/edit");
      await expect(page.getByText(PDF.name)).toBeVisible();
      await expectFormOrder(page, info, { files, shapeName: m.shape[shape], ratio });
    });
  }
}
