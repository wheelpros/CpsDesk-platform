import ar from "../../src/locales/ar/index";
import en from "../../src/locales/en/index";
import { expectNoViolations } from "../support/accessibility";
import {
  agencyUrl,
  browseLikeAgencyVisitors,
  DEMO_PASSWORD,
  latestEmailTo,
  linkIn,
  sessionFile,
} from "../support/environment";
import { expect, test } from "../support/fixtures";
import { api, emailFor, inviteStaff, uniqueName } from "./settings-pages";

for (const { subdomain, text } of [
  { subdomain: "acme", text: en.auth.confirmEmail },
  { subdomain: "beta", text: (ar as unknown as typeof en).auth.confirmEmail },
]) {
  test(`a colleague confirms the email their Director corrected, ${subdomain}`, async ({
    browser,
    request,
  }, info) => {
    const director = await browser.newContext({ storageState: sessionFile(subdomain) });
    const office = await director.newPage();
    await office.goto(agencyUrl(subdomain, "/settings"));
    const name = uniqueName("Moved", info.project.name);
    const since = new Date(Date.now() - 1000);
    const { id, email } = await inviteStaff(office, subdomain, name);

    const visitor = await browser.newContext({ ...info.project.use, storageState: undefined });
    await browseLikeAgencyVisitors(visitor);
    const page = await visitor.newPage();
    const invitation = await latestEmailTo(request, email, since);
    await page.goto(agencyUrl(subdomain, "/sign-in"));
    await api(page, "POST", "/invitations/accept", {
      token: /#token=([\w-]{43})/.exec(linkIn(invitation.text))![1],
      name,
      password: DEMO_PASSWORD,
    });

    const corrected = emailFor(`${name} new`, subdomain);
    await api(office, "PUT", `/settings/staff/${id}/email`, { email: corrected });
    const mail = await latestEmailTo(request, corrected, since);
    await page.goto(linkIn(mail.text));
    await expect(page.getByRole("heading", { level: 1, name: text.title })).toBeVisible();
    await expect(page.getByText(corrected)).toBeVisible();
    await expectNoViolations(page);
    await page.getByRole("button", { name: text.action }).click();
    await expect(page.getByRole("heading", { level: 1, name: text.doneTitle })).toBeVisible();

    // The link works once.
    await page.reload();
    await expect(page.getByRole("alert")).toContainText(text.gone);
    const search = `/settings/staff?search=${encodeURIComponent(corrected)}`;
    const { items } = await api<{ items: { id: string }[] }>(office, "GET", search);
    expect(items).toMatchObject([{ id, email: corrected }]);
    await Promise.all([director.close(), visitor.close()]);
  });
}
