import { notificationPreferencesSchema } from "@cpsdesk/contracts";
import { describe, expect, it } from "vitest";
import { recorderOf } from "../support/notifications";
import { agencyIdOf, caller, signInAs } from "../support/people";
import { hostOf as host } from "../support/test-app";
import { twoAgencies } from "../support/two-agencies";

const agencies = twoAgencies();
const { call } = agencies;

async function noticeIn(subdomain: string) {
  const app = agencies.testApp.app;
  const me = (await call("GET", "/api/auth/me", host(subdomain))).json();
  await recorderOf(app).notify(await agencyIdOf(app, subdomain), {
    type: "forms.answered",
    targetId: crypto.randomUUID(),
    params: { title: "Beta form", actor: "Someone" },
    recipientIds: [me.id],
  });
  return (await call("GET", "/api/notifications", host(subdomain))).json().items[0];
}

describe("notifications across agencies", () => {
  it("can't list, read or unread another agency's notice", async () => {
    const theirs = await noticeIn("beta");
    const tries = await Promise.all([
      call("POST", `/api/notifications/${theirs.id}/read`, host("acme")),
      call("POST", `/api/notifications/${theirs.id}/unread`, host("acme")),
    ]);
    expect(tries.map((res) => res.statusCode)).toEqual([404, 404]);
    const mine = (await call("GET", "/api/notifications", host("acme"))).json();
    expect(mine.items.map((i: { id: string }) => i.id)).not.toContain(theirs.id);

    await call("POST", "/api/notifications/read-all", host("acme"), {});
    const still = (await call("GET", "/api/notifications", host("beta"))).json().items[0];
    expect(still).toMatchObject({ id: theirs.id, read: false });
  });

  it("can't send a notice to another agency's people", async () => {
    const app = agencies.testApp.app;
    const outsider = (await call("GET", "/api/auth/me", host("beta"))).json();
    const got = await recorderOf(app).notify(await agencyIdOf(app, "acme"), {
      type: "forms.released",
      targetId: crypto.randomUUID(),
      params: { title: "Acme form" },
      recipientIds: [outsider.id],
    });
    expect(got).toEqual([]);
  });

  it("keeps each client owner's delivery choices separate from staff and other owners", async () => {
    const { app } = agencies.testApp;
    const path = "/api/notifications/preferences";
    const acme = caller(app, "acme");
    const beta = caller(app, "beta");
    const acmeOwner = await signInAs(app, "client", "acme");
    const betaOwner = await signInAs(app, "client", "beta");

    async function read(request: ReturnType<typeof caller>, user: string) {
      const response = await request(user, "GET", path);
      expect(response.statusCode).toBe(200);
      return notificationPreferencesSchema.parse(response.json());
    }

    const staff = await read(acme, agencies.cookies.acme!);
    const original = await read(beta, betaOwner);
    const quiet = { category: "forms", email: false, push: false };
    const saved = await acme(acmeOwner, "PUT", path, { categories: [quiet], sound: false });
    expect(saved.statusCode).toBe(200);
    const preferences = notificationPreferencesSchema.parse(saved.json());
    expect(preferences.categories).toContainEqual(quiet);
    expect(preferences.sound).toBe(false);
    expect(await read(acme, acmeOwner)).toEqual(preferences);
    expect(await read(acme, agencies.cookies.acme!)).toEqual(staff);
    expect(await read(beta, betaOwner)).toEqual(original);

    const emailOnly = { category: "forms", email: true, push: false };
    const changed = await beta(betaOwner, "PUT", path, { categories: [emailOnly], sound: true });
    expect(changed.statusCode).toBe(200);
    const updated = await read(beta, betaOwner);
    expect(updated.categories).toContainEqual(emailOnly);
    expect(updated.sound).toBe(true);
    expect(await read(acme, acmeOwner)).toEqual(preferences);
  });
});
