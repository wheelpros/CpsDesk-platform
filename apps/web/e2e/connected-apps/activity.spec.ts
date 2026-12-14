import { expectNoViolations } from "../support/accessibility";
import { agencyUrl, sessionFile } from "../support/environment";
import { test, expect } from "../support/fixtures";
import { mockConnectedApps } from "./connected-apps-mock";

for (const locale of ["en", "ar"] as const) {
  const host = locale === "en" ? "acme" : "beta";
  test.describe("Tracking AI activity " + locale, () => {
    test.use({ locale, storageState: sessionFile(host) });
    test("pages through agency calls and resets to page one on actor search", async ({ page }) => {
      await mockConnectedApps(page);
      await page.route("**/api/audit-events/ai/activity?*", (route) => {
        const query = new URL(route.request().url()).searchParams;
        const current = Number(query.get("page"));
        const filtered = query.has("actor");
        const items = Array.from({ length: current === 1 && !filtered ? 10 : 1 }, (_, i) => ({
          id: "00000000-0000-4000-8000-00000000000" + i,
          actorName: filtered ? "Aisha" : current === 1 ? "Sara" : "Nadia",
          application: "ChatGPT",
          operation: "whoami",
          outcome: "success",
          durationMs: 3,
          createdAt: "2026-12-03T09:00:00.000Z",
        }));
        return route.fulfill({
          json: { items, page: current, pageSize: 10, total: filtered ? 1 : 11 },
        });
      });
      await page.goto(agencyUrl(host, "/tracking"));
      const activity = page
        .locator("section")
        .filter({
          has: page.getByRole("heading", {
            name: locale === "en" ? "AI activity" : "نشاط الذكاء الاصطناعي",
          }),
        })
        .last();
      await expect(activity.getByText("whoami")).toHaveCount(10);
      await activity.getByRole("navigation").getByText("2", { exact: true }).click();
      await expect(activity.getByText("Nadia")).toBeVisible();
      await activity
        .getByRole("textbox", { name: locale === "en" ? "Person" : "الشخص" })
        .fill("Aisha");
      await expect(activity.getByText("Aisha")).toBeVisible();
      await expect(activity.getByRole("navigation")).toHaveCount(0);
      await expectNoViolations(page);
    });
  });
}
