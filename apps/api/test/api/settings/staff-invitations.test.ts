import { describe, expect, it } from "vitest";
import { chats, withTenant } from "@cpsdesk/db";
import { staffSuite } from "./staff-suite";

const { suite, asDirector, url, invite, person, linkTokenOf, visitor, ageLinks, trackedFor } =
  staffSuite();

const cancel = (id: string) => asDirector("DELETE", url(id, "/invitation"));
const resend = (id: string) => asDirector("POST", url(id, "/invitation"));
const TEN_DAYS = 10 * 24 * 60;

describe("an invitation's life", () => {
  it("is Invited with its end date, then Expired, then Invited again once resent", async () => {
    const { id, email } = await invite("Expiring Person");
    const fresh = await person("Expiring", id);
    expect(fresh.status).toBe("invited");
    expect(new Date(fresh.invitationExpiresAt!).getTime()).toBeGreaterThan(Date.now());

    await ageLinks(id, TEN_DAYS);
    const expired = await person("Expiring", id);
    expect(expired.status).toBe("expired");
    expect(new Date(expired.invitationExpiresAt!).getTime()).toBeLessThan(Date.now());
    const listed = await asDirector("GET", "/api/settings/staff?status=expired");
    expect(listed.json().items.map((p: { id: string }) => p.id)).toContain(id);
    const invited = await asDirector("GET", "/api/settings/staff?status=invited");
    expect(invited.json().items.map((p: { id: string }) => p.id)).not.toContain(id);

    expect((await resend(id)).statusCode).toBe(204);
    expect((await person("Expiring", id)).status).toBe("invited");
    const opened = await visitor("/api/invitations/check", { token: await linkTokenOf(email) });
    expect(opened.statusCode).toBe(200);
  });

  it("goes out at most once a minute", async () => {
    const { id } = await invite();
    const again = await resend(id);
    expect(again.statusCode).toBe(409);
    expect(again.json().error.code).toBe("invitation_too_soon");
    await ageLinks(id, 2);
    expect((await resend(id)).statusCode).toBe(204);
  });
});

describe("cancelling an invitation", () => {
  it("removes the account, stops the link and frees the email", async () => {
    const { id, email } = await invite("Wrong Person");
    const token = await linkTokenOf(email);
    expect((await cancel(id)).statusCode).toBe(204);
    expect(await person("Wrong Person", id)).toBeUndefined();
    expect((await visitor("/api/invitations/check", { token })).statusCode).toBe(410);
    expect((await trackedFor(id))[0]).toMatchObject({
      action: "staff.invite_cancelled",
      before: { name: "Wrong Person", email },
    });
    await invite("Right Person", email);
  });

  it("is refused once they have joined", async () => {
    const { f } = suite();
    const joined = await f.staff("admin", "Joined Already");
    const res = await cancel(joined.id);
    expect(res.statusCode).toBe(409);
    expect(res.json().error.code).toBe("already_joined");
  });

  it("is refused while a conversation would go with them", async () => {
    const { f } = suite();
    const { id } = await invite("Busy Invitee");
    const other = await f.staff("admin", "Chat Partner");
    const [first, second] = [id, other.id].sort();
    await withTenant(f.owner.db, f.acmeId, (tx) =>
      tx
        .insert(chats)
        .values({ agencyId: f.acmeId, kind: "staff", staffUserId: first!, peerUserId: second! }),
    );
    const res = await cancel(id);
    expect(res.statusCode).toBe(409);
    expect(res.json().error.code).toBe("invitation_in_use");
    expect((await person("Busy Invitee", id)).status).toBe("invited");
  });
});
