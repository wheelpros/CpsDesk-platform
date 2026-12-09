import { describe, expect, it } from "vitest";
import { NotificationRecorder } from "../../../src/modules/notifications/record/notification-recorder";
import { agencyIdOf } from "../support/people";
import { hostOf as host } from "../support/test-app";
import { twoAgencies } from "../support/two-agencies";

const agencies = twoAgencies();
const { call } = agencies;

async function noticeIn(subdomain: string) {
  const app = agencies.testApp.app;
  const me = (await call("GET", "/api/auth/me", host(subdomain))).json();
  await app.get(NotificationRecorder).notify(await agencyIdOf(app, subdomain), {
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
    const got = await app.get(NotificationRecorder).notify(await agencyIdOf(app, "acme"), {
      type: "forms.released",
      targetId: crypto.randomUUID(),
      params: { title: "Acme form" },
      recipientIds: [outsider.id],
    });
    expect(got).toEqual([]);
  });
});
