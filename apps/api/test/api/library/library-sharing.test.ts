import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { ClientFilePage, LibraryFile, SharedFilePage } from "@cpsdesk/contracts";
import { clientStaff, demoEmail, eq, libraryFiles, users, withTenant } from "@cpsdesk/db";
import { PRIVATE, uploader } from "../support/library-fixtures";
import { signInAs } from "../support/people";
import { projectFixtures, type ProjectFixtures } from "../support/project-fixtures";
import { signIn, startTestApp, type TestApp } from "../support/test-app";

let testApp: TestApp;
let f: ProjectFixtures;
let director: string;
let client: string;
let owner: { id: string; cookie: string };
let upload: ReturnType<typeof uploader>;
const clientEmail = demoEmail("client", "acme");

beforeAll(async () => {
  testApp = await startTestApp();
  f = await projectFixtures(testApp);
  director = await signIn(testApp.app, "acme");
  client = await signInAs(testApp.app, "client");
  owner = await f.staff("account_manager", "Olivia Owner");
  await assign(owner.id, f.northwind);
  upload = uploader(testApp);
}, 240_000);

afterAll(async () => {
  await f?.close();
  await testApp?.close();
});

const assign = (userId: string, clientAccountId: string) =>
  withTenant(f.owner.db, f.acmeId, (tx) =>
    tx
      .insert(clientStaff)
      .values({ agencyId: f.acmeId, clientAccountId, userId })
      .onConflictDoNothing(),
  );

const setAudience = (cookie: string, id: string, clientIds: string[]) =>
  f.call(cookie, "PUT", `/api/library/files/${id}/audience`, { team: PRIVATE, clientIds });

async function sharedFile(name: string, clientIds = [f.northwind]): Promise<LibraryFile> {
  const file = await upload.upload(owner.cookie, { name });
  const res = await setAudience(owner.cookie, file.id, clientIds);
  if (res.statusCode !== 200) throw new Error(res.body);
  return res.json();
}

const clientList = async (query = ""): Promise<SharedFilePage> =>
  (await f.call(client, "GET", `/api/library/shared${query}`)).json();
const profileList = async (cookie: string, id = f.northwind): Promise<ClientFilePage> =>
  (await f.call(cookie, "GET", `/api/clients/${id}/files`)).json();

describe("sharing with a client", () => {
  it("shows the file to the client with no folder, staff name or other client", async () => {
    const file = await sharedFile("october.pdf");
    expect(file.clients).toEqual([{ id: f.northwind, name: "Northwind Trading" }]);
    const item = (await clientList()).items.find((i) => i.id === file.id)!;
    expect(item).toMatchObject({ name: "october.pdf", isNew: true });
    expect(Object.keys(item).sort()).toEqual(
      [
        "downloadUrl",
        "id",
        "isNew",
        "kind",
        "name",
        "preview",
        "previewUrl",
        "sharedAt",
        "sizeBytes",
      ].sort(),
    );
    expect((await f.call(client, "GET", file.previewUrl!)).statusCode).toBe(200);
    expect((await f.call(client, "GET", file.downloadUrl)).statusCode).toBe(302);
  });

  it("only reaches clients the sharer is assigned to", async () => {
    const file = await upload.upload(owner.cookie, { name: "reach.pdf" });
    expect((await setAudience(owner.cookie, file.id, [f.blueDune])).statusCode).toBe(404);
    expect((await setAudience(owner.cookie, file.id, [crypto.randomUUID()])).statusCode).toBe(404);
    const share = { fileIds: [file.id], clientIds: [f.blueDune] };
    expect((await f.call(owner.cookie, "POST", "/api/library/shares", share)).statusCode).toBe(404);
    const options = (await f.call(owner.cookie, "GET", "/api/library/audience-options")).json();
    expect(options.clients).toEqual([{ id: f.northwind, name: "Northwind Trading" }]);
    const all = (await f.call(director, "GET", "/api/library/audience-options")).json();
    expect(all.clients.length).toBeGreaterThan(1);
  });

  it("keeps a share with a client the owner can no longer reach", async () => {
    const mover = await f.staff("account_manager", "Moe Ver");
    await assign(mover.id, f.blueDune);
    const file = await upload.upload(mover.cookie, { name: "kept.pdf" });
    await setAudience(mover.cookie, file.id, [f.blueDune]);
    await withTenant(f.owner.db, f.acmeId, (tx) =>
      tx.delete(clientStaff).where(eq(clientStaff.userId, mover.id)),
    );
    const res = await setAudience(mover.cookie, file.id, []);
    expect(res.json().clients.map((c: { id: string }) => c.id)).toEqual([f.blueDune]);
  });

  it("won't share someone else's file, even one that was shared with the team", async () => {
    const theirs = await upload.upload(owner.cookie, {
      name: "theirs.pdf",
      team: { access: "everyone", userIds: [] },
    });
    const share = { fileIds: [theirs.id], clientIds: [f.northwind] };
    expect((await f.call(director, "POST", "/api/library/shares", share)).statusCode).toBe(404);
    expect((await setAudience(director, theirs.id, [f.northwind])).statusCode).toBe(404);
  });

  it("stops at once, for the sharer or the Director and nobody else", async () => {
    const helper = await f.staff("account_manager", "Hal Per");
    await assign(helper.id, f.northwind);
    const file = await sharedFile("stop.pdf");
    const url = `/api/library/files/${file.id}/shares/${f.northwind}`;
    expect((await f.call(helper.cookie, "DELETE", url)).statusCode).toBe(403);
    expect((await f.call(client, "DELETE", url)).statusCode).toBe(403);
    expect((await f.call(director, "DELETE", url)).statusCode).toBe(204);
    expect((await f.call(director, "DELETE", url)).statusCode).toBe(404);
    expect((await f.call(client, "GET", file.previewUrl!)).statusCode).toBe(404);
    expect((await f.call(client, "GET", file.downloadUrl)).statusCode).toBe(404);
    expect((await f.call(owner.cookie, "GET", file.previewUrl!)).statusCode).toBe(200);
  });
});

describe("telling the client", () => {
  it("sends one email for a batch, naming the agency and not the files", async () => {
    const files = [
      await upload.upload(owner.cookie, { name: "batch-a.pdf" }),
      await upload.upload(owner.cookie, { name: "batch-b.pdf" }),
      await upload.upload(owner.cookie, { name: "batch-c.pdf" }),
    ];
    const before = testApp.mail.sent.length;
    const share = { fileIds: files.map((file) => file.id), clientIds: [f.northwind] };
    expect((await f.call(owner.cookie, "POST", "/api/library/shares", share)).statusCode).toBe(204);
    await testApp.mailSettled();
    const sent = testApp.mail.sent.slice(before).filter((mail) => mail.to === clientEmail);
    expect(sent).toHaveLength(1);
    expect(sent[0]!.subject).toContain("3 files");
    expect(sent[0]!.text).toContain("/files");
    expect(sent[0]!.text).not.toContain("batch-a");
  });

  it("doesn't tell anyone twice about the same share", async () => {
    const file = await sharedFile("once.pdf");
    await testApp.mailSettled();
    const before = testApp.mail.sent.length;
    await setAudience(owner.cookie, file.id, [f.northwind]);
    const again = { fileIds: [file.id], clientIds: [f.northwind] };
    await f.call(owner.cookie, "POST", "/api/library/shares", again);
    await testApp.mailSettled();
    expect(testApp.mail.sent.length).toBe(before);
  });
});

describe("the client's list", () => {
  it("marks a file seen for the person who opened it, by opening or downloading", async () => {
    const opened = await sharedFile("opened.pdf");
    const downloaded = await sharedFile("downloaded.pdf");
    const fresh = await sharedFile("fresh.pdf");
    const seen = await f.call(client, "POST", `/api/library/shared/${opened.id}/seen`);
    expect(seen.statusCode).toBe(204);
    await f.call(client, "POST", `/api/library/shared/${opened.id}/seen`);
    await f.call(client, "GET", downloaded.downloadUrl);
    const ids = (await clientList("?status=new")).items.map((item) => item.id);
    expect(ids).toContain(fresh.id);
    expect(ids).not.toContain(opened.id);
    expect(ids).not.toContain(downloaded.id);
  });

  it("searches and filters, and hides what wasn't shared with this client", async () => {
    const hidden = await upload.upload(owner.cookie, { name: "hidden.pdf" });
    await sharedFile("needle.pdf");
    expect((await clientList("?q=needle")).items.map((i) => i.name)).toEqual(["needle.pdf"]);
    expect((await clientList("?kind=image")).total).toBe(0);
    expect((await clientList("?q=hidden")).total).toBe(0);
    expect((await f.call(client, "POST", `/api/library/shared/${hidden.id}/seen`)).statusCode).toBe(
      404,
    );
  });

  it("is for clients only", async () => {
    expect((await f.call(director, "GET", "/api/library/shared")).statusCode).toBe(403);
    for (const url of ["/api/library/folders", "/api/library/audience-options"]) {
      expect((await f.call(client, "GET", url)).statusCode).toBe(403);
    }
  });
});

describe("a client profile's files", () => {
  it("lists what anyone shared, with who and when, and who may stop it", async () => {
    const file = await sharedFile("profile.pdf");
    const helper = await f.staff("account_manager", "Percy Profile");
    await assign(helper.id, f.northwind);
    const rowFor = async (cookie: string) =>
      (await profileList(cookie)).items.find((item) => item.id === file.id)!;
    expect(await rowFor(helper.cookie)).toMatchObject({
      name: "profile.pdf",
      sharedBy: { id: owner.id, name: "Olivia Owner" },
      canStopSharing: false,
    });
    expect((await rowFor(owner.cookie)).canStopSharing).toBe(true);
    expect((await rowFor(director)).canStopSharing).toBe(true);
    expect((await f.call(helper.cookie, "GET", file.downloadUrl)).statusCode).toBe(302);
  });

  it("is closed to staff without client details or without this client", async () => {
    const file = await sharedFile("closed.pdf");
    const admin = await f.staff("admin", "Ada Min");
    await assign(admin.id, f.northwind);
    const stranger = await f.staff("account_manager", "Strange R");
    const url = `/api/clients/${f.northwind}/files`;
    expect((await f.call(admin.cookie, "GET", url)).statusCode).toBe(403);
    expect((await f.call(stranger.cookie, "GET", url)).statusCode).toBe(404);
    for (const cookie of [admin.cookie, stranger.cookie]) {
      expect((await f.call(cookie, "GET", file.downloadUrl)).statusCode).toBe(404);
    }
    expect((await f.call(client, "GET", url)).statusCode).toBe(403);
  });
});

describe("when people and clients change", () => {
  it("moves shares to the account that stays after a merge, without duplicates", async () => {
    const both = await sharedFile("both.pdf");
    await f.call(director, "POST", "/api/clients", {
      ownerName: "Dupe Owner",
      ownerEmail: `dupe-${Date.now()}@example.test`,
      company: "Northwind Trading",
    });
    const page = (await f.call(director, "GET", "/api/clients?search=Northwind")).json().items;
    const duplicate = page.find((item: { id: string }) => item.id !== f.northwind);
    await f.grant(owner.id, "clients.view_all");
    const only = await sharedFile("only-duplicate.pdf", [duplicate.id]);
    await setAudience(owner.cookie, both.id, [f.northwind, duplicate.id]);
    const merged = await f.call(director, "POST", `/api/clients/${f.northwind}/merge`, {
      from: duplicate.id,
      confirm: "MERGE",
    });
    expect(merged.statusCode).toBe(204);
    const names = (await clientList("?q=")).items.map((item) => item.name);
    expect(names).toContain("only-duplicate.pdf");
    const after = (await f.call(owner.cookie, "GET", "/api/library/files?q=both.pdf")).json();
    expect(after.items[0].clients).toHaveLength(1);
    expect(only.id).toBeTruthy();
    await f.grant(owner.id, "clients.view_all", false);
  });

  it("hands a removed colleague's files to the Director and leaves clients theirs", async () => {
    const leaver = await f.staff("account_manager", "Lea Ver");
    await assign(leaver.id, f.northwind);
    const file = await upload.upload(leaver.cookie, { name: "handed-over.pdf" });
    await setAudience(leaver.cookie, file.id, [f.northwind]);
    await withTenant(f.owner.db, f.acmeId, (tx) => tx.delete(users).where(eq(users.id, leaver.id)));
    const [row] = await withTenant(f.owner.db, f.acmeId, (tx) =>
      tx.select().from(libraryFiles).where(eq(libraryFiles.id, file.id)),
    );
    const me = (await f.call(director, "GET", "/api/auth/me")).json();
    expect(row!.ownerUserId).toBe(me.id);
    expect((await clientList("?q=handed-over")).total).toBe(1);
  });
});
