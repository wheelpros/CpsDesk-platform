import { expectNoViolations } from "../support/accessibility";
import { agencyUrl, sessionFile } from "../support/environment";
import { expect, test } from "../support/fixtures";
import { api, inviteStaff, uniqueName } from "./settings-pages";

const PAGES = [
  { lang: "en", subdomain: "acme", clientEmail: "client@acme", team: "Team", badge: "Deactivated" },
  { lang: "ar", subdomain: "beta", clientEmail: "client@beta", team: "الفريق", badge: "معطّل" },
] as const;

for (const { lang, subdomain, clientEmail, team, badge } of PAGES) {
  test.describe(`a deactivated teammate, ${lang}`, () => {
    test.use({ locale: lang, storageState: sessionFile(subdomain) });

    test("is marked in the client's team", async ({ page }, info) => {
      const name = uniqueName("Leaver", info.project.name);
      await page.goto(agencyUrl(subdomain, "/clients"));
      const clients = await api<{ items: { id: string }[] }>(
        page,
        "GET",
        `/clients?search=${clientEmail}`,
      );
      const clientId = clients.items[0]!.id;
      const { id } = await inviteStaff(page, subdomain, name);
      await api(page, "POST", `/clients/${clientId}/staff`, { userId: id });

      await page.goto(agencyUrl(subdomain, `/clients/${clientId}`));
      const member = page
        .getByRole("region", { name: team, exact: true })
        .getByRole("listitem")
        .filter({ hasText: name });
      await expect(member).toBeVisible();
      await expect(member.getByText(badge)).toHaveCount(0);

      await api(page, "PUT", `/settings/staff/${id}/active`, { active: false });
      await page.reload();
      await expect(member.getByText(badge)).toBeVisible();
      await expectNoViolations(page);
      await api(page, "DELETE", `/clients/${clientId}/staff/${id}`);
    });
  });
}
