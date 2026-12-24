import { describe, expect, it } from "vitest";
import { clientStaff, eq, rolePermissions, withTenant } from "@cpsdesk/db";
import { contentTestbed, createPost, getPost } from "./content-testbed";

const bed = contentTestbed();
const approval = (id: string) => `/api/content/${id}/approval`;
const ask = async (cookie: string, id: string) =>
  (await bed.f.call(cookie, "POST", approval(id), { note: null })).statusCode;
const withdraw = async (cookie: string, id: string) =>
  (await bed.f.call(cookie, "DELETE", approval(id))).statusCode;
const mayAsk = async (cookie: string, id: string) =>
  (await getPost(bed, cookie, id)).json().can.askApproval;
const clientFor = async (cookie: string) =>
  (await bed.f.call(cookie, "GET", "/api/content/options"))
    .json()
    .clients.find((client: { id: string }) => client.id === bed.f.northwind);

/** On Northwind's team, which with a place on the post is all the record rule asks. */
const joinTeam = (userId: string) =>
  withTenant(bed.f.owner.db, bed.f.acmeId, (tx) =>
    tx
      .insert(clientStaff)
      .values({ agencyId: bed.f.acmeId, clientAccountId: bed.f.northwind, userId })
      .onConflictDoNothing(),
  );
/** Someone new on Northwind's team, and a post of the manager's with them on it that they can open. */
async function teammate(role: "admin" | "super_admin", name: string) {
  const person = await bed.f.staff(role, name);
  await joinTeam(person.id);
  const id = await createPost(bed, bed.as.manager, {
    publishNow: true,
    teammates: [{ userId: person.id }],
  });
  return { ...person, post: id };
}

describe("asking a client to approve a post", () => {
  it("is off for an Admin on the post, sending and withdrawing alike", async () => {
    const admin = await teammate("admin", "Ada Admin");
    expect(await mayAsk(admin.cookie, admin.post)).toBe(false);
    expect(await ask(admin.cookie, admin.post)).toBe(403);
    expect(await ask(bed.as.manager, admin.post)).toBe(201);
    expect(await withdraw(admin.cookie, admin.post)).toBe(403);
    expect((await getPost(bed, bed.as.manager, admin.post)).json().approval).toBe("pending");
  });

  it("opens to an Admin who was given it, on their own posts", async () => {
    const admin = await teammate("admin", "Granted Admin");
    await bed.f.grant(admin.id, "content.ask_approval");
    expect(await mayAsk(admin.cookie, admin.post)).toBe(true);
    expect(await ask(admin.cookie, admin.post)).toBe(201);
    expect(await withdraw(admin.cookie, admin.post)).toBe(200);
  });

  it("lets a Super Admin ask for the posts they are on, and no others", async () => {
    const superAdmin = await teammate("super_admin", "Sam Super");
    expect(await ask(superAdmin.cookie, superAdmin.post)).toBe(201);
    const elsewhere = await createPost(bed, bed.as.manager, { publishNow: true });
    await bed.f.grant(superAdmin.id, "content.view_all");
    expect(await mayAsk(superAdmin.cookie, elsewhere)).toBe(false);
    expect(await ask(superAdmin.cookie, elsewhere)).toBe(403);
  });

  it("is the Director's always", async () => {
    const id = await createPost(bed, bed.as.manager);
    expect(await ask(bed.as.director, id)).toBe(201);
    expect(await withdraw(bed.as.director, id)).toBe(200);
  });

  it("isn't opened by the right to publish", async () => {
    const manager = await bed.f.staff("account_manager", "Publisher only");
    await joinTeam(manager.id);
    await bed.f.grant(manager.id, "content.ask_approval", false);
    const id = await createPost(bed, manager.cookie);
    expect(await ask(manager.cookie, id)).toBe(403);
    expect(await clientFor(manager.cookie)).toMatchObject({ canAskApproval: false });
  });

  it("tells the form which clients a new post may go to", async () => {
    const superAdmin = await bed.f.staff("super_admin", "Form Super");
    await bed.f.grant(superAdmin.id, "clients.view_all");
    expect(await clientFor(superAdmin.cookie)).toMatchObject({ canAskApproval: false });
    await joinTeam(superAdmin.id);
    expect(await clientFor(superAdmin.cookie)).toMatchObject({ canAskApproval: true });
  });

  it("gives an agency with saved role choices the default, keeping those choices", async () => {
    await withTenant(bed.f.owner.db, bed.f.acmeId, (tx) =>
      tx.insert(rolePermissions).values({
        agencyId: bed.f.acmeId,
        role: "admin",
        permission: "content.create",
        allowed: true,
      }),
    );
    const admin = await bed.f.staff("admin", "Custom Admin");
    const me = async (cookie: string) => (await bed.f.call(cookie, "GET", "/api/auth/me")).body;
    expect(await me(admin.cookie)).toContain('"content.create"');
    expect(await me(admin.cookie)).not.toContain('"content.ask_approval"');
    await withTenant(bed.f.owner.db, bed.f.acmeId, (tx) =>
      tx.delete(rolePermissions).where(eq(rolePermissions.role, "admin")),
    );
  });
});
