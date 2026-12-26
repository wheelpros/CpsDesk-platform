/* A post's pictures take the chosen shape, and its words sit beside or under them. */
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
      await page.getByRole("textbox", { name: m.form.caption }).fill(caption);
      await expectFits(page);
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
    });
  }
}
