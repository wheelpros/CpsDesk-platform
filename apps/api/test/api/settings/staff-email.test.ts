import { describe, expect, it } from "vitest";
import { DEMO_PASSWORD, eq, users, withTenant } from "@cpsdesk/db";
import { staffSuite } from "./staff-suite";

const { suite, asDirector, url, invite, person, linkTokenOf, visitor, ageLinks, trackedFor } =
  staffSuite();

const change = (id: string, email: string) => asDirector("PUT", url(id, "/email"), { email });
const signInWith = (email: string) =>
  visitor("/api/auth/sign-in", { email, password: DEMO_PASSWORD });
const emailOf = async (id: string) => {
  const { f } = suite();
  const [row] = await withTenant(f.owner.db, f.acmeId, (tx) =>
    tx.select().from(users).where(eq(users.id, id)),
  );
  return row!.email;
};

describe("correcting the email of someone who hasn't joined", () => {
  it("sends the invitation to the new address and stops the old link", async () => {
    const { id, email } = await invite("Typo Person");
    const old = await linkTokenOf(email);
    const res = await change(id, "Typo.Fixed@acme.test");
    expect(res.json()).toMatchObject({ email: "typo.fixed@acme.test", status: "invited" });
    expect((await visitor("/api/invitations/check", { token: old })).statusCode).toBe(410);
    const opened = await visitor("/api/invitations/check", {
      token: await linkTokenOf("typo.fixed@acme.test"),
    });
    expect(opened.json()).toMatchObject({ email: "typo.fixed@acme.test" });
    expect((await trackedFor(id))[0]).toMatchObject({
      action: "staff.email_changed",
      before: { email },
      after: { email: "typo.fixed@acme.test" },
    });
  });
});

describe("changing the email of someone who has joined", () => {
  it("waits until the new address confirms it, then tells the old one", async () => {
    const { f, testApp } = suite();
    const { id } = await f.staff("admin", "Moving Mailbox");
    const before = await emailOf(id);
    const after = "moving.mailbox@acme.test";
    const res = await change(id, after);
    expect(res.json()).toMatchObject({ email: before, pendingEmail: after });
    expect((await signInWith(before)).statusCode).toBe(200);

    const token = await linkTokenOf(after);
    const opened = await visitor("/api/auth/email-change/check", { token });
    expect(opened.json()).toEqual({ name: "Moving Mailbox", email: after });
    expect(await emailOf(id)).toBe(before);
    expect((await visitor("/api/auth/email-change/confirm", { token })).statusCode).toBe(204);

    expect((await signInWith(after)).statusCode).toBe(200);
    expect((await signInWith(before)).statusCode).toBe(401);
    expect((await visitor("/api/auth/email-change/confirm", { token })).statusCode).toBe(410);
    expect(await person("Moving", id)).toMatchObject({ email: after, pendingEmail: null });
    await testApp.mailSettled();
    expect(testApp.mail.lastTo(before)!.subject).toContain("new email");
  });

  it("can be withdrawn, and the link stops", async () => {
    const { f } = suite();
    const { id } = await f.staff("admin", "Second Thoughts");
    await change(id, "second.thoughts@acme.test");
    const token = await linkTokenOf("second.thoughts@acme.test");
    const res = await asDirector("DELETE", url(id, "/email"));
    expect(res.json()).toMatchObject({ pendingEmail: null });
    expect((await visitor("/api/auth/email-change/confirm", { token })).statusCode).toBe(410);
  });

  it("expires, and isn't accepted as any other link", async () => {
    const { f } = suite();
    const { id } = await f.staff("admin", "Slow Reader");
    await change(id, "slow.reader@acme.test");
    const token = await linkTokenOf("slow.reader@acme.test");
    for (const path of ["/api/invitations/check", "/api/auth/password-reset/check"]) {
      expect((await visitor(path, { token })).statusCode, path).toBe(410);
    }
    await ageLinks(id, 10 * 24 * 60);
    expect((await visitor("/api/auth/email-change/check", { token })).statusCode).toBe(410);
    expect((await person("Slow Reader", id)).pendingEmail).toBeNull();
  });

  it("is refused when someone took the address before it was confirmed", async () => {
    const { f } = suite();
    const { id } = await f.staff("admin", "Too Late");
    await change(id, "contested@acme.test");
    const token = await linkTokenOf("contested@acme.test");
    await invite("Quicker Person", "contested@acme.test");
    const res = await visitor("/api/auth/email-change/confirm", { token });
    expect(res.statusCode).toBe(409);
    expect(res.json().error.code).toBe("email_taken");
  });
});

describe("an email that is already in use", () => {
  it("says so, and says when it belongs to someone deactivated", async () => {
    const { f } = suite();
    const gone = await f.staff("admin", "Left Last Year");
    const here = await f.staff("admin", "Still Here");
    await asDirector("PUT", url(gone.id, "/active"), { active: false });
    const taken = await change(here.id, "client@acme.test");
    expect(taken.json().error.code).toBe("email_taken");
    const former = await change(here.id, await emailOf(gone.id));
    expect(former.json().error.code).toBe("email_deactivated");
    const invited = await asDirector("POST", "/api/settings/staff", {
      name: "Rehired",
      email: await emailOf(gone.id),
      role: "admin",
      departmentId: null,
      reportsToId: null,
    });
    expect(invited.json().error.code).toBe("email_deactivated");
  });
});
