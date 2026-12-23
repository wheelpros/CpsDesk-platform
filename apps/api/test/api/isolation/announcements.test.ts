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
      call("GET", sentUrl, host("acme")),
      call("PATCH", sentUrl, host("acme"), {
        title: "Ours",
        body: "Now",
        eventDate: null,
        version: 1,
      }),
      putPicture(agencies.testApp, agencies.cookies.acme!, `${sentUrl}/image`),
      call("DELETE", `${sentUrl}/image`, host("acme")),
      call("DELETE", sentUrl, host("acme"), { confirm: "DELETE" }),
    ]);
    expect(tries.map((res) => res.statusCode)).toEqual([404, 404, 404, 404, 404, 404, 404]);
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

  it("can't add another agency's people to an announcement already sent", async () => {
    const optionsAt = async (name: string): Promise<{ id: string }[]> =>
      (await call("GET", "/api/announcements/recipients?audience=team", host(name))).json().items;
    const [ours, theirs] = await Promise.all([optionsAt("acme"), optionsAt("beta")]);
    const text = { title: "Ours only", body: "Inside news", eventDate: null };
    const { id } = (
      await call("POST", "/api/announcements", host("acme"), {
        ...text,
        audience: "team",
        everyone: false,
        recipientIds: [ours[0]!.id],
        email: false,
      })
    ).json();
    const url = `/api/announcements/sent/${id}`;
    const added = await call("PATCH", url, host("acme"), {
      ...text,
      version: 1,
      recipients: { everyone: false, recipientIds: [ours[0]!.id, theirs[0]!.id] },
    });
    expect(added.statusCode).toBe(400);
    expect(added.json().error.code).toBe("recipient_unavailable");
    const { people, version } = (await call("GET", url, host("acme"))).json();
    expect({ ids: people.map((p: { id: string }) => p.id), version }).toEqual({
      ids: [ours[0]!.id],
      version: 1,
    });
  });
});
