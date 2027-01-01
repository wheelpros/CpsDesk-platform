import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { LibraryFile, LibraryPage } from "@cpsdesk/contracts";
import { eq, libraryFiles, withTenant } from "@cpsdesk/db";
import { EVERYONE, PDF, people, png, PRIVATE, uploader } from "../support/library-fixtures";
import { signInAs } from "../support/people";
import { projectFixtures, type ProjectFixtures } from "../support/project-fixtures";
import { signIn, startTestApp, type TestApp } from "../support/test-app";

let testApp: TestApp;
let f: ProjectFixtures;
let director: string;
let client: string;
let owner: { id: string; cookie: string };
let colleague: { id: string; cookie: string };
let upload: ReturnType<typeof uploader>;

beforeAll(async () => {
  testApp = await startTestApp({ s3: true });
  f = await projectFixtures(testApp);
  director = await signIn(testApp.app, "acme");
  client = await signInAs(testApp.app, "client");
  owner = await f.staff("account_manager", "Olivia Owner");
  colleague = await f.staff("admin", "Colin Colleague");
  upload = uploader(testApp);
}, 240_000);

afterAll(async () => {
  await f?.close();
  await testApp?.close();
});

const list = async (cookie: string, query = ""): Promise<LibraryPage> =>
  (await f.call(cookie, "GET", `/api/library/files${query}`)).json();
const names = async (cookie: string, query = "") =>
  (await list(cookie, query)).items.map((item) => item.name);
const rowOf = async (id: string) =>
  (
    await withTenant(f.owner.db, f.acmeId, (tx) =>
      tx.select().from(libraryFiles).where(eq(libraryFiles.id, id)),
    )
  )[0];

describe("uploading", () => {
  it("keeps the file in the agency's folder, private, with the type read from its bytes", async () => {
    const file = await upload.upload(owner.cookie, { name: "عقد.pdf" });
    expect(file).toMatchObject({
      name: "عقد.pdf",
      kind: "pdf",
      sizeBytes: PDF.length,
      mine: true,
      folder: null,
      team: { access: "none", people: [] },
      clients: [],
      preview: "pdf",
    });
    const row = await rowOf(file.id);
    expect(row!.storageKey).toMatch(new RegExp(`^agencies/${f.acmeId}/library/${owner.id}/`));
    expect(await testApp.store.get(row!.storageKey)).toEqual(PDF);
  });

  it("gives pictures a re-encoded preview and keeps the original", async () => {
    const content = await png();
    const file = await upload.upload(owner.cookie, { name: "sofa.png", content });
    expect(file.preview).toBe("image");
    const res = await f.call(owner.cookie, "GET", file.previewUrl!);
    expect(res.headers["content-type"]).toBe("image/webp");
    expect(res.headers["content-security-policy"]).toContain("sandbox");
    expect(await testApp.store.get((await rowOf(file.id))!.storageKey)).toEqual(content);
  });

  it("refuses types it doesn't keep and leaves nothing behind", async () => {
    const before = (await list(owner.cookie)).total;
    const exe = Buffer.concat([Buffer.from("MZ"), Buffer.alloc(200)]);
    for (const input of [
      { name: "setup.exe", content: exe },
      { name: "invoice.pdf", content: exe },
      { name: "page.html", content: Buffer.from("<html></html>") },
    ]) {
      expect((await upload.send(owner.cookie, input)).statusCode).toBe(415);
    }
    expect((await list(owner.cookie)).total).toBe(before);
  });

  it("refuses files over 50 MB, empty ones and malformed options", async () => {
    const big = Buffer.concat([PDF, Buffer.alloc(50 * 1024 * 1024)]);
    expect((await upload.send(owner.cookie, { content: big })).statusCode).toBe(413);
    expect((await upload.send(owner.cookie, { content: Buffer.alloc(0) })).statusCode).toBe(400);
    expect((await upload.send(owner.cookie, { options: "{" })).statusCode).toBe(400);
    const nobody = JSON.stringify({ folderId: null, team: { access: "people", userIds: [] } });
    expect((await upload.send(owner.cookie, { options: nobody })).statusCode).toBe(400);
  });

  it("is for staff with Files", async () => {
    const barred = await f.staff("admin", "Barred");
    await f.grant(barred.id, "pages.files", false);
    expect((await upload.send(barred.cookie)).statusCode).toBe(403);
    expect((await f.call(barred.cookie, "GET", "/api/library/files")).statusCode).toBe(403);
    expect((await upload.send(client)).statusCode).toBe(403);
    expect((await f.call(client, "GET", "/api/library/files")).statusCode).toBe(403);
  });
});

describe("the library list", () => {
  it("pages, searches, filters and sorts", async () => {
    const me = await f.staff("super_admin", "Lena Lister");
    for (let i = 0; i < 11; i++) {
      await upload.upload(me.cookie, {
        name: `report ${String(i).padStart(2, "0")}.pdf`,
        content: Buffer.concat([PDF, Buffer.alloc(i * 10)]),
      });
    }
    await upload.upload(me.cookie, { name: "100% sofa.png", content: await png() });
    const first = await list(me.cookie);
    expect(first).toMatchObject({ total: 12, page: 1, pageSize: 10, kinds: { pdf: 11, image: 1 } });
    expect(first.items).toHaveLength(10);
    expect(await names(me.cookie, "?page=2")).toHaveLength(2);
    expect(await names(me.cookie, "?kind=image")).toEqual(["100% sofa.png"]);
    expect(await names(me.cookie, "?q=100%25")).toEqual(["100% sofa.png"]);
    expect((await names(me.cookie, "?sort=largest"))[0]).toMatch(/report 10|sofa/);
    expect((await names(me.cookie, "?sort=name"))[0]).toBe("100% sofa.png");
    expect((await list(me.cookie, "?kind=nonsense")).total).toBe(12);
  });

  it("narrows by who sees a file", async () => {
    const me = await f.staff("account_manager", "Stan Status");
    const secret = await upload.upload(me.cookie, { name: "secret.pdf" });
    await upload.upload(me.cookie, { name: "team.pdf", team: people(colleague.id) });
    await f.grant(me.id, "clients.view_all");
    await f.call(me.cookie, "PUT", `/api/library/files/${secret.id}/audience`, {
      team: PRIVATE,
      clientIds: [f.northwind],
    });
    await upload.upload(me.cookie, { name: "only-me.pdf" });
    expect(await names(me.cookie, "?status=private")).toEqual(["only-me.pdf"]);
    expect(await names(me.cookie, "?status=team")).toEqual(["team.pdf"]);
    expect(await names(me.cookie, "?status=clients")).toEqual(["secret.pdf"]);
    expect(await names(me.cookie, `?client=${f.northwind}`)).toEqual(["secret.pdf"]);
    expect(await names(me.cookie, `?client=${f.blueDune}`)).toEqual([]);
  });
});

describe("privacy", () => {
  it("hides a private file from everyone else, the Director included", async () => {
    const file = await upload.upload(owner.cookie, { name: "private.pdf" });
    for (const cookie of [director, colleague.cookie, client]) {
      expect((await f.call(cookie, "GET", file.previewUrl!)).statusCode).toBe(404);
      expect((await f.call(cookie, "GET", file.downloadUrl)).statusCode).toBe(404);
    }
    expect(await names(director)).not.toContain("private.pdf");
    const tries = [
      f.call(director, "PATCH", `/api/library/files/${file.id}`, { name: "mine.pdf" }),
      f.call(director, "DELETE", `/api/library/files/${file.id}`, { confirm: "DELETE" }),
      f.call(director, "PUT", `/api/library/files/${file.id}/audience`, {
        team: EVERYONE,
        clientIds: [],
      }),
      f.call(director, "DELETE", `/api/library/files/not-an-id`, { confirm: "DELETE" }),
    ];
    for (const res of await Promise.all(tries)) expect(res.statusCode).toBe(404);
  });

  it("shows a file for everyone to staff with Files, named by its owner and nothing else", async () => {
    const folder = (
      await f.call(owner.cookie, "POST", "/api/library/folders", { name: "Secret folder" })
    ).json();
    const file = await upload.upload(owner.cookie, {
      name: "handbook.pdf",
      team: EVERYONE,
      folderId: folder.id,
    });
    const seen = (await list(colleague.cookie, "?status=from_team")).items.find(
      (item) => item.id === file.id,
    ) as LibraryFile;
    expect(seen).toMatchObject({
      mine: false,
      owner: { id: owner.id, name: "Olivia Owner" },
      folder: null,
      team: null,
      clients: [],
    });
    expect((await f.call(colleague.cookie, "GET", file.previewUrl!)).statusCode).toBe(200);
    expect((await f.call(client, "GET", file.previewUrl!)).statusCode).toBe(404);
    const rename = f.call(colleague.cookie, "PATCH", `/api/library/files/${file.id}`, {
      name: "taken.pdf",
    });
    expect((await rename).statusCode).toBe(404);
  });

  it("shows a file for chosen people only to them, while they hold Files", async () => {
    const other = await f.staff("admin", "Otto Other");
    const chosen = await f.staff("admin", "Cho Sen");
    const file = await upload.upload(owner.cookie, {
      name: "for-cho.pdf",
      team: people(chosen.id),
    });
    expect(await names(chosen.cookie)).toContain("for-cho.pdf");
    expect((await f.call(chosen.cookie, "GET", file.previewUrl!)).statusCode).toBe(200);
    expect((await f.call(other.cookie, "GET", file.previewUrl!)).statusCode).toBe(404);
    expect((await f.call(director, "GET", file.previewUrl!)).statusCode).toBe(404);
    await f.grant(chosen.id, "pages.files", false);
    expect((await f.call(chosen.cookie, "GET", file.previewUrl!)).statusCode).toBe(404);
  });

  it("stops showing it as soon as the owner changes their mind", async () => {
    const file = await upload.upload(owner.cookie, { name: "oops.pdf", team: EVERYONE });
    expect((await f.call(colleague.cookie, "GET", file.previewUrl!)).statusCode).toBe(200);
    const res = await f.call(owner.cookie, "PUT", `/api/library/files/${file.id}/audience`, {
      team: PRIVATE,
      clientIds: [],
    });
    expect(res.json().team).toEqual({ access: "none", people: [] });
    expect((await f.call(colleague.cookie, "GET", file.previewUrl!)).statusCode).toBe(404);
  });

  it("only shares with active colleagues who can open Files", async () => {
    const barred = await f.staff("admin", "Nofiles");
    await f.grant(barred.id, "pages.files", false);
    const [clientPerson] = (await f.call(director, "GET", `/api/clients/${f.northwind}`)).json()
      .people;
    for (const id of [barred.id, clientPerson.id, crypto.randomUUID()]) {
      expect((await upload.send(owner.cookie, { team: people(id) })).statusCode).toBe(400);
    }
    const options = (await f.call(owner.cookie, "GET", "/api/library/audience-options")).json();
    const offered = options.people.map((person: { id: string }) => person.id);
    expect(offered).toContain(colleague.id);
    expect(offered).not.toContain(barred.id);
    expect(offered).not.toContain(owner.id);
  });
});

describe("changing a file", () => {
  it("renames it and moves it between the owner's folders, keeping the extension", async () => {
    const file = await upload.upload(owner.cookie, { name: "draft.pdf" });
    const url = `/api/library/files/${file.id}`;
    const folder = (
      await f.call(owner.cookie, "POST", "/api/library/folders", { name: "Finals" })
    ).json();
    const moved = await f.call(owner.cookie, "PATCH", url, {
      name: "final.pdf",
      folderId: folder.id,
    });
    expect(moved.json()).toMatchObject({ name: "final.pdf", folder: { name: "Finals" } });
    expect(await names(owner.cookie, `?folder=${folder.id}`)).toEqual(["final.pdf"]);
    expect((await f.call(owner.cookie, "PATCH", url, { name: "final.exe" })).statusCode).toBe(400);
    expect((await f.call(owner.cookie, "PATCH", url, {})).statusCode).toBe(400);
    const theirs = (
      await f.call(colleague.cookie, "POST", "/api/library/folders", { name: "Theirs" })
    ).json();
    expect((await f.call(owner.cookie, "PATCH", url, { folderId: theirs.id })).statusCode).toBe(
      404,
    );
  });

  it("deletes the row and its objects, once DELETE is typed", async () => {
    const file = await upload.upload(owner.cookie, { name: "gone.png", content: await png() });
    const url = `/api/library/files/${file.id}`;
    const row = (await rowOf(file.id))!;
    expect((await f.call(owner.cookie, "DELETE", url, { confirm: "delete" })).statusCode).toBe(400);
    expect((await f.call(owner.cookie, "DELETE", url, { confirm: "DELETE" })).statusCode).toBe(204);
    expect(await rowOf(file.id)).toBeUndefined();
    expect(await testApp.store.get(row.storageKey)).toBeNull();
    expect(await testApp.store.get(row.previewKey!)).toBeNull();
  });
});

describe("folders", () => {
  it("are private, counted, renamed, and leave their files when deleted", async () => {
    const call = (method: "GET" | "POST" | "PATCH" | "DELETE", url: string, body?: object) =>
      f.call(owner.cookie, method, `/api/library/folders${url}`, body);
    const folder = (await call("POST", "", { name: "  Contracts  " })).json();
    expect(folder.name).toBe("Contracts");
    const file = await upload.upload(owner.cookie, { name: "in-folder.pdf", folderId: folder.id });
    const listed = (await call("GET", "")).json().items;
    expect(listed.find((item: { id: string }) => item.id === folder.id)).toMatchObject({
      files: 1,
      lastFileAt: expect.any(String),
    });
    const others = (await f.call(director, "GET", "/api/library/folders")).json().items;
    expect(others.map((item: { id: string }) => item.id)).not.toContain(folder.id);
    for (const [method, body] of [
      ["PATCH", { name: "X" }],
      ["DELETE", undefined],
    ] as const) {
      const res = await f.call(director, method, `/api/library/folders/${folder.id}`, body);
      expect(res.statusCode).toBe(404);
    }
    expect((await call("PATCH", `/${folder.id}`, { name: "Signed" })).statusCode).toBe(204);
    expect((await call("POST", "", { name: " " })).statusCode).toBe(400);
    expect((await call("DELETE", `/${folder.id}`)).statusCode).toBe(204);
    expect((await rowOf(file.id))!.folderId).toBeNull();
  });

  it("can't share a name with another of the same person's", async () => {
    const save = (cookie: string, name: string, id = "") =>
      f.call(cookie, id ? "PATCH" : "POST", `/api/library/folders${id && `/${id}`}`, { name });
    const brand = (await save(owner.cookie, "Brand kit")).json();
    const again = await save(owner.cookie, " BRAND kit ");
    expect(again.statusCode).toBe(409);
    expect(again.json().error.code).toBe("folder_exists");
    const other = (await save(owner.cookie, "Logos")).json();
    expect((await save(owner.cookie, "brand kit", other.id)).statusCode).toBe(409);
    expect((await save(owner.cookie, "Brand Kit", brand.id)).statusCode).toBe(204);
    expect((await save(director, "Brand kit")).statusCode).toBe(201);
  });
});

describe("downloading", () => {
  it("redirects to a short-lived link that downloads the original under its name", async () => {
    const file = await upload.upload(owner.cookie, { name: "تقرير الربع.pdf" });
    const res = await f.call(owner.cookie, "GET", file.downloadUrl);
    expect(res.statusCode).toBe(302);
    expect(res.headers["cache-control"]).toBe("no-store");
    const link = new URL(res.headers.location!);
    expect(link.searchParams.get("X-Amz-Expires")).toBe("60");
    const fetched = await fetch(link);
    expect(fetched.status).toBe(200);
    expect(fetched.headers.get("content-disposition")).toContain(
      encodeURIComponent("تقرير الربع.pdf"),
    );
    expect(fetched.headers.get("content-disposition")).toMatch(/^attachment/);
    expect(Buffer.from(await fetched.arrayBuffer())).toEqual(PDF);
    link.searchParams.set("X-Amz-Signature", "0".repeat(64));
    expect((await fetch(link)).status).toBe(403);
  });

  it("is written to the audit log", async () => {
    const file = await upload.upload(owner.cookie, { name: "audited.pdf" });
    await f.call(owner.cookie, "GET", file.downloadUrl);
    const events = (await f.call(director, "GET", "/api/audit-events")).json().items;
    expect(
      events
        .filter((event: { target: { id: string } }) => event.target.id === file.id)
        .map((event: { action: string }) => event.action),
    ).toEqual(["library.file_downloaded", "library.file_uploaded"]);
  });

  it("previews only the start of a long text file", async () => {
    const content = Buffer.alloc(500 * 1024, "line of text\n");
    const file = await upload.upload(owner.cookie, { name: "log.txt", content });
    const res = await f.call(owner.cookie, "GET", file.previewUrl!);
    expect(res.statusCode).toBe(200);
    expect(res.rawPayload.length).toBe(200 * 1024);
    expect(res.headers["content-type"]).toContain("text/plain");
  });
});
