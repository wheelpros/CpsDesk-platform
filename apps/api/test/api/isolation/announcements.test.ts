import { describe, expect, it } from "vitest";
import { hostOf as host } from "../support/test-app";
import { twoAgencies } from "../support/two-agencies";
import { putPicture } from "../announcements/announcement-fixtures";

const agencies = twoAgencies();
const { call } = agencies;

describe("announcements across agencies", () => {
  it("can't open, picture or address another agency's announcement or people", async () => {
    const sent = await call("POST", "/api/announcements", host("beta"), {
      audience: "team",
      everyone: true,
      title: "Beta only",
      body: "Inside news",
      email: false,
    });
    const created = sent.json();
    const theirs = created.id as string;
    const sentUrl = `/api/announcements/sent/${theirs}`;
    const tries = await Promise.all([
      call("GET", `/api/announcements/${theirs}`, host("acme")),
      call("GET", `/api/announcements/${theirs}/image`, host("acme")),
      call("PATCH", sentUrl, host("acme"), { title: "Ours", body: "Now", eventDate: null }),
      putPicture(agencies.testApp, agencies.cookies.acme!, `${sentUrl}/image`),
      call("DELETE", `${sentUrl}/image`, host("acme")),
      call("DELETE", sentUrl, host("acme"), { confirm: "DELETE" }),
    ]);
    expect(tries.map((res) => res.statusCode)).toEqual([404, 404, 404, 404, 404, 404]);
    const sentAt = async (name: string) =>
      (await call("GET", "/api/announcements/sent", host(name))).json().items;
    expect(await sentAt("beta")).toContainEqual(
      expect.objectContaining({ id: theirs, title: "Beta only", editedAt: null }),
    );
    expect(await sentAt("acme")).not.toContainEqual(expect.objectContaining({ id: theirs }));

    const betaPeople = (
      await call("GET", "/api/announcements/recipients?audience=clients", host("beta"))
    ).json();
    const acmePeople = (
      await call("GET", "/api/announcements/recipients?audience=clients", host("acme"))
    ).json();
    const ids = (list: { items: { id: string }[] }) => list.items.map((item) => item.id);
    expect(ids(acmePeople)).not.toEqual(expect.arrayContaining(ids(betaPeople)));

    const reach = await call("POST", "/api/announcements", host("acme"), {
      audience: "clients",
      everyone: false,
      recipientIds: ids(betaPeople),
      title: "Wrong agency",
      body: "Should go nowhere",
      email: false,
    });
    expect(reach.statusCode).toBe(409);
  });
});
