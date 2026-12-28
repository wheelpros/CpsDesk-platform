import { QueryClient } from "@tanstack/react-query";
import { createInstance } from "i18next";
import { describe, expect, it } from "vitest";
import { reloadOnLanguageChange } from "./use-reload-on-language-change";

async function setUp() {
  const i18n = createInstance();
  await i18n.init({ lng: "en", resources: {} });
  const queryClient = new QueryClient();
  queryClient.setQueryData(["projects"], "projects in English");
  return { i18n, queryClient, stale: () => queryClient.getQueryState(["projects"])?.isInvalidated };
}

describe("reloadOnLanguageChange", () => {
  it("marks every answer for reloading when the language changes", async () => {
    const { i18n, queryClient, stale } = await setUp();
    reloadOnLanguageChange(i18n, queryClient);
    await i18n.changeLanguage("ar");
    expect(stale()).toBe(true);
  });

  it("stops once told to", async () => {
    const { i18n, queryClient, stale } = await setUp();
    reloadOnLanguageChange(i18n, queryClient)();
    await i18n.changeLanguage("ar");
    expect(stale()).toBe(false);
  });
});
