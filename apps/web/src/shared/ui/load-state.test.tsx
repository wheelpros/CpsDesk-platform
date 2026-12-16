import { LOCALES } from "@cpsdesk/contracts";
import i18n from "i18next";
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, describe, expect, it } from "vitest";
import { applyLocale } from "@/shared/i18n/i18n";
import { ApiRequestError } from "@/shared/lib/api";
import { LoadFailure } from "./load-failure";
import { LoadingRows } from "./loading-rows";

function feedback(view: React.ReactElement, role: string) {
  const root = document.createElement("div");
  root.innerHTML = renderToStaticMarkup(view);
  return root.querySelector(`[role="${role}"]`)?.textContent;
}

describe("list feedback", () => {
  afterAll(() => applyLocale("en"));

  it.each(LOCALES)("announces loading and a neutral missing resource in %s", async (locale) => {
    await applyLocale(locale);
    expect(feedback(<LoadingRows />, "status")).toBe(i18n.t("loading"));
    const missing = new ApiRequestError(404, "not_found", "internal detail");
    expect(feedback(<LoadFailure error={missing} />, "alert")).toBe(i18n.t("errors.notFound"));
    expect(
      feedback(<LoadFailure status={404} notFoundMessage="Project unavailable" />, "alert"),
    ).toBe("Project unavailable");
    expect(
      feedback(<LoadFailure status={403} notFoundMessage="Project unavailable" />, "alert"),
    ).toBe(i18n.t("errors.noAccess"));
    expect(feedback(<LoadFailure status={500} />, "alert")).toBe(i18n.t("errors.loadFailed"));
  });
});
