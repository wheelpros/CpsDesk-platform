import type { Locator } from "@playwright/test";
import { expectNoViolations } from "../support/accessibility";
import { expect, test, type Page } from "../support/fixtures";
import { agencyUrl, sessionFile } from "../support/environment";
import {
  failSpeech,
  fakeSpeechEngine,
  hear,
  removeSpeechEngine,
  speechLanguage,
} from "../support/speech";

async function openClientNote(page: Page, subdomain: string, client: string, label: string) {
  await page.goto(agencyUrl(subdomain, "/clients"));
  await page.getByRole("searchbox").fill(client);
  await page.getByRole("link", { name: client }).first().click();
  const note = page.getByLabel(label);
  await expect(note).toBeVisible();
  return note;
}

/** The note's own mic; an edit form elsewhere on the page has one too. */
const micOf = (note: Locator, name: string) =>
  note.locator("xpath=..").getByRole("button", { name });

/** The mic sits in the box's top corner on the reading side, and the text starts after it. */
async function expectMicBeforeText(note: Locator, mic: Locator, side: "left" | "right") {
  const layout = await note.evaluate(
    (box, { micBox, side }) => {
      const field = box.getBoundingClientRect();
      const button = micBox!.getBoundingClientRect();
      const style = getComputedStyle(box);
      return {
        fromLeft: button.left - field.left,
        fromRight: field.right - button.right,
        textStartsAt: parseFloat(side === "left" ? style.paddingLeft : style.paddingRight),
        buttonWidth: button.width,
        placeholderDirection: style.direction,
      };
    },
    { micBox: await mic.elementHandle(), side },
  );
  const gap = side === "left" ? layout.fromLeft : layout.fromRight;
  expect(gap).toBeLessThan(12);
  expect(layout.textStartsAt).toBeGreaterThanOrEqual(gap + layout.buttonWidth);
  expect(layout.placeholderDirection).toBe(side === "left" ? "ltr" : "rtl");
}

test.describe("voice typing in English", () => {
  test.use({ storageState: sessionFile("acme") });

  test.beforeEach(async ({ page }) => fakeSpeechEngine(page));

  test("the mic comes before the placeholder, and dictated text saves like typing", async ({
    page,
  }, info) => {
    // Desktop and phone share this note, so each run says something new.
    const said = `Call them on Monday ${info.project.name} ${Date.now().toString(36)}`;
    const note = await openClientNote(page, "acme", "Northwind Trading", "Internal note");
    await note.fill("");
    const mic = micOf(note, "Dictate");
    await expectMicBeforeText(note, mic, "left");
    await expectNoViolations(page);

    await mic.click();
    const stop = micOf(note, "Stop dictating (Esc)");
    await expect(stop).toHaveAttribute("aria-pressed", "true");
    await expect.poll(() => speechLanguage(page)).toBe("en-US");

    await hear(page, said);
    await expect(note).toHaveValue(said);
    await expect(page.getByText(`${said.length} / `)).toBeVisible();

    await note.press("Escape");
    await expect(mic).toHaveAttribute("aria-pressed", "false");
    await page.getByRole("button", { name: "Save note" }).click();
    await expect(page.getByText("Saved.")).toBeVisible();
  });

  test("a blocked microphone says how to allow it", async ({ page }) => {
    const note = await openClientNote(page, "acme", "Northwind Trading", "Internal note");
    await micOf(note, "Dictate").click();
    await failSpeech(page, "not-allowed");
    await expect(page.getByText("Microphone access is blocked.", { exact: false })).toBeVisible();
    await expect(micOf(note, "Dictate")).toHaveAttribute("aria-pressed", "false");
  });
});

test.describe("voice typing in Arabic", () => {
  test.use({ storageState: sessionFile("beta") });

  test.beforeEach(async ({ page }) => fakeSpeechEngine(page));

  test("the mic sits on the right, before the Arabic placeholder, and listens in Arabic", async ({
    page,
  }) => {
    const note = await openClientNote(page, "beta", "مطاعم الواحة", "ملاحظة داخلية");
    await note.fill("");
    const mic = micOf(note, "إملاء صوتي");
    await expectMicBeforeText(note, mic, "right");
    await expectNoViolations(page);

    await mic.click();
    const stop = micOf(note, "إيقاف الإملاء (Esc)");
    await expect(stop).toHaveAttribute("aria-pressed", "true");
    await expect.poll(() => speechLanguage(page)).toBe("ar-EG");
    await hear(page, "اتصل بهم يوم الاثنين");
    await expect(note).toHaveValue("اتصل بهم يوم الاثنين");
    await stop.click();
    await expect(mic).toHaveAttribute("aria-pressed", "false");
  });
});

test.describe("voice typing where the browser has no speech engine", () => {
  test.use({ storageState: sessionFile("acme") });

  test.beforeEach(async ({ page }) => removeSpeechEngine(page));

  test("shows no mic", async ({ page }) => {
    const note = await openClientNote(page, "acme", "Northwind Trading", "Internal note");
    await expect(note).toBeEditable();
    await expect(micOf(note, "Dictate")).toHaveCount(0);
  });
});
