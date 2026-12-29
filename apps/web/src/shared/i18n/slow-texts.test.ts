import type { Locale } from "@cpsdesk/contracts";
import i18n from "i18next";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { applyLocale, openInLocale } from "./i18n";
import { loadTexts } from "./load-texts";

vi.mock("./load-texts", () => ({ loadTexts: vi.fn() }));

/** Downloads that arrive, or fail, when the test says so. */
const downloads = new Map<Locale, { arrive: () => void; fail: () => void }>();

beforeEach(() => {
  vi.mocked(loadTexts).mockImplementation((locale) => {
    if (locale === "en") return Promise.resolve();
    return new Promise((resolve, reject) => {
      downloads.set(locale, { arrive: resolve, fail: () => reject(new Error("offline")) });
    });
  });
});
afterEach(() => applyLocale("en"));

it("keeps the language chosen last when an earlier one arrives after it", async () => {
  const french = applyLocale("fr");
  const german = applyLocale("de");
  downloads.get("de")!.arrive();
  await german;
  downloads.get("fr")!.arrive();
  await french;
  expect(i18n.language).toBe("de");
  expect(document.documentElement.lang).toBe("de");
});

it("opens in English when the language can't be downloaded", async () => {
  const opened = openInLocale("ar");
  downloads.get("ar")!.fail();
  await opened;
  expect(i18n.language).toBe("en");
  expect(document.documentElement.dir).toBe("ltr");
});

it("leaves the language alone when a download nobody waits for fails", async () => {
  const arabic = openInLocale("ar");
  const german = applyLocale("de");
  downloads.get("de")!.arrive();
  await german;
  downloads.get("ar")!.fail();
  await arabic;
  expect(i18n.language).toBe("de");
});
