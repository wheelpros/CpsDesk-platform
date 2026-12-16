import { expect, test } from "@playwright/test";
import ar from "../../src/locales/ar";
import de from "../../src/locales/de";
import en from "../../src/locales/en";
import es from "../../src/locales/es";
import fr from "../../src/locales/fr";
import italian from "../../src/locales/it";
import { LANGUAGE_OPTIONS } from "../../src/shared/preferences/language-options";
import { agencyUrl } from "../support/environment";
import { expectNoSideScroll } from "../support/forms";

const copy = { ar, de, en, es, fr, it: italian };

test.use({ locale: "en-US", reducedMotion: "reduce" });

test("the language menu keeps the email and translates its validation error", async ({ page }) => {
  await page.goto(agencyUrl("acme", "/forgot-password"));
  const email = page.getByRole("textbox");
  await email.fill("alex@");
  await email.press("Tab");
  await expect(email).toHaveAccessibleDescription(en.auth.emailInvalid);

  const trigger = page.getByRole("button", { name: "Language: English" });
  await trigger.press("Enter");
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();

  let current = en.preferences.language;
  for (const { value, name } of LANGUAGE_OPTIONS) {
    await page.getByTitle(current, { exact: true }).press("Enter");
    const item = page.getByRole("menuitemradio", { name, exact: true });
    await expect(item).toHaveAttribute("lang", value);
    await item.press("Enter");
    const { auth, preferences } = copy[value];
    current = preferences.language;
    await expect(page.locator("html")).toHaveAttribute("lang", value);
    await expect(page.locator("html")).toHaveAttribute("dir", value === "ar" ? "rtl" : "ltr");
    await expect(page).toHaveTitle(new RegExp(auth.forgotTitle));
    await expect(email).toHaveValue("alex@");
    await expect(email).toHaveAttribute("dir", "ltr");
    await expect(email).toHaveAccessibleName(auth.email);
    await expect(email).toHaveAccessibleDescription(auth.emailInvalid);
    await expectNoSideScroll(page);
  }
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "it");
});
