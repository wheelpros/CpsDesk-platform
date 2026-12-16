import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq, storedFiles, withTenant } from "@cpsdesk/db";
import { multipartFile } from "../support/multipart";
import { signInAs } from "../support/people";
import { projectBody, projectFixtures, type ProjectFixtures } from "../support/project-fixtures";
import { hostOf, originOf, signIn, startTestApp, type TestApp } from "../support/test-app";

let testApp: TestApp;
let f: ProjectFixtures;
let director: string;
let manager: string;
let admin: string;
let client: string;
let projectId: string;

const PDF = Buffer.from("%PDF-1.7\n1 0 obj << >> endobj\ntrailer << >>\n%%EOF");
const png = () =>
  sharp({ create: { width: 64, height: 32, channels: 3, background: "#cc3300" } })
    .png()
    .toBuffer();

beforeAll(async () => {
  testApp = await startTestApp({ s3: true });
  f = await projectFixtures(testApp);
  director = await signIn(testApp.app, "acme");
  manager = await signInAs(testApp.app, "account_manager");
  admin = await signInAs(testApp.app, "admin");
  client = await signInAs(testApp.app, "client");
  projectId = await newProject();
}, 240_000);

afterAll(async () => {
  await f?.close();
  await testApp?.close();
});

async function newProject(clientId = f.northwind) {
  return (await f.call(director, "POST", "/api/projects", projectBody(clientId))).json()
    .id as string;
}

async function newPhase(
  cookie: string,
  overrides: Record<string, unknown> = {},
  project = projectId,
) {
  const res = await f.call(cookie, "POST", `/api/projects/${project}/phases`, {
    title: "Files phase",
    link: null,
    description: "",
    date: null,
    time: null,
    dueDate: null,
    priority: "medium",
    notes: null,
    publishNow: true,
    teammates: [],
    ...overrides,
  });
  return res.json().id as string;
}

function upload(
  cookie: string,
  method: "POST" | "PUT",
  url: string,
  file: { name: string; type: string; content: Buffer },
) {
  const { payload, contentType } = multipartFile("file", file);
  return testApp.app.inject({
    method,
    url,
    payload,
    headers: {
      host: hostOf("acme"),
      origin: originOf("acme"),
      cookie,
      "content-type": contentType,
    },
  });
}

const phaseFiles = (phaseId: string, kind: string, project = projectId) =>
  `/api/projects/${project}/phases/${phaseId}/files?kind=${kind}`;
const pdf = (name = "brief.pdf") => ({ name, type: "application/pdf", content: PDF });
const download = (cookie: string, url: string) => f.call(cookie, "GET", url);

const keyOf = async (fileId: string) => {
  const [row] = await withTenant(f.owner.db, f.acmeId, (tx) =>
    tx.select().from(storedFiles).where(eq(storedFiles.id, fileId)),
  );
  return row?.storageKey;
};

describe("phase documents", () => {
  it("are stored in S3 and download as attachments with the type read from the bytes", async () => {
    const phaseId = await newPhase(manager);
    const res = await upload(manager, "POST", phaseFiles(phaseId, "team"), pdf("تقرير.pdf"));
    expect(res.statusCode).toBe(201);
    const [file] = res.json().teamFiles;
    expect(file).toMatchObject({
      name: "تقرير.pdf",
      contentType: "application/pdf",
      sizeBytes: PDF.length,
    });
    expect(
      (await keyOf(file.id))!.startsWith(
        `agencies/${f.acmeId}/projects/${projectId}/phases/${phaseId}/`,
      ),
    ).toBe(true);

    const got = await download(manager, file.url);
    expect(got.statusCode).toBe(200);
    expect(got.rawPayload).toEqual(PDF);
    expect(got.headers["content-type"]).toBe("application/pdf");
    expect(got.headers["content-disposition"]).toMatch(
      /^attachment; filename=".*\.pdf"; filename\*=UTF-8''/,
    );
    expect(got.headers["content-security-policy"]).toBe("default-src 'none'; sandbox");
  });

  it("refuse bytes that aren't what they claim, and anything too big", async () => {
    const phaseId = await newPhase(manager);
    const html = {
      name: "invoice.pdf",
      type: "application/pdf",
      content: Buffer.from("<script>alert(1)</script>"),
    };
    expect((await upload(manager, "POST", phaseFiles(phaseId, "client"), html)).statusCode).toBe(
      415,
    );
    const huge = { ...pdf(), content: Buffer.concat([PDF, Buffer.alloc(8 * 1024 * 1024)]) };
    expect((await upload(manager, "POST", phaseFiles(phaseId, "team"), huge)).statusCode).toBe(413);
    expect(
      (await f.call(manager, "POST", `${phaseFiles(phaseId, "team")}`.replace("team", "secret")))
        .statusCode,
    ).toBe(400);
  });

  it("hold five to a list", async () => {
    const phaseId = await newPhase(manager);
    for (let i = 1; i <= 5; i++) {
      expect(
        (await upload(manager, "POST", phaseFiles(phaseId, "team"), pdf(`${i}.pdf`))).statusCode,
      ).toBe(201);
    }
    expect(
      (await upload(manager, "POST", phaseFiles(phaseId, "team"), pdf("6.pdf"))).statusCode,
    ).toBe(409);
    expect((await upload(manager, "POST", phaseFiles(phaseId, "client"), pdf())).statusCode).toBe(
      201,
    );
  });

  it("are changed only by whoever may edit the phase", async () => {
    const phaseId = await newPhase(manager);
    expect((await upload(admin, "POST", phaseFiles(phaseId, "team"), pdf())).statusCode).toBe(403);
    expect((await upload(client, "POST", phaseFiles(phaseId, "team"), pdf())).statusCode).toBe(403);
  });

  it("preserve a file when removal is forbidden or the phase belongs to a different project", async () => {
    const phaseId = await newPhase(manager);
    const [file] = (await upload(manager, "POST", phaseFiles(phaseId, "team"), pdf())).json()
      .teamFiles;
    const removal = (project: string) =>
      `/api/projects/${project}/phases/${phaseId}/files/${file.id}`;
    expect((await f.call(admin, "DELETE", removal(projectId))).statusCode).toBe(403);
    const otherProject = await newProject();
    expect((await f.call(manager, "DELETE", removal(otherProject))).statusCode).toBe(404);
    const wrongPhase = await upload(
      manager,
      "POST",
      phaseFiles(phaseId, "team", otherProject),
      pdf(),
    );
    expect(wrongPhase.statusCode).toBe(404);
    expect((await download(manager, file.url)).rawPayload).toEqual(PDF);
  });

  it("leave S3 when removed", async () => {
    const phaseId = await newPhase(manager);
    const [file] = (await upload(manager, "POST", phaseFiles(phaseId, "team"), pdf())).json()
      .teamFiles;
    const key = (await keyOf(file.id))!;
    const res = await f.call(
      manager,
      "DELETE",
      `/api/projects/${projectId}/phases/${phaseId}/files/${file.id}`,
    );
    expect(res.json().teamFiles).toEqual([]);
    expect(await testApp.store.get(key)).toBeNull();
  });
});

describe("pictures", () => {
  it("keeps a project image until an editor removes it from the right project", async () => {
    const id = await newProject();
    const path = `/api/projects/${id}/image`;
    const image = { name: "cover.png", type: "image/png", content: await png() };
    const uploaded = await upload(director, "PUT", path, image);
    expect(uploaded.statusCode).toBe(200);
    const url = uploaded.json().imageUrl;
    expect((await f.call(admin, "DELETE", path)).statusCode).toBe(403);
    const missing = "/api/projects/00000000-0000-4000-8000-000000000000/image";
    expect((await f.call(director, "DELETE", missing)).statusCode).toBe(404);
    expect((await download(director, url)).statusCode).toBe(200);
    const removed = await f.call(director, "DELETE", path);
    expect(removed.statusCode).toBe(200);
    expect(removed.json().imageUrl).toBeNull();
    expect((await download(director, url)).statusCode).toBe(404);
  });

  it("are re-encoded and show inline", async () => {
    const phaseId = await newPhase(manager);
    const res = await upload(manager, "POST", phaseFiles(phaseId, "gallery"), {
      name: "shot.png",
      type: "image/png",
      content: await png(),
    });
    const [picture] = res.json().gallery;
    expect(picture).toMatchObject({ name: "shot.webp", contentType: "image/webp" });
    const got = await download(manager, picture.url);
    expect(got.headers["content-disposition"]).toMatch(/^inline;/);
    expect((await sharp(got.rawPayload).metadata()).format).toBe("webp");
    const pdfAsImage = await upload(manager, "POST", phaseFiles(phaseId, "gallery"), pdf());
    expect(pdfAsImage.statusCode).toBe(415);
  });

  it("replace the phase's cover and the project's image, removing the old object", async () => {
    const phaseId = await newPhase(manager);
    const cover = `/api/projects/${projectId}/phases/${phaseId}/cover`;
    const image = { name: "c.png", type: "image/png", content: await png() };
    const first = (await upload(manager, "PUT", cover, image)).json().cover;
    const second = (await upload(manager, "PUT", cover, image)).json().cover;
    expect(second.id).not.toBe(first.id);
    expect(await keyOf(first.id)).toBeUndefined();
    expect((await download(manager, first.url)).statusCode).toBe(404);
    expect((await f.call(manager, "DELETE", cover)).json().cover).toBeNull();

    const project = await upload(director, "PUT", `/api/projects/${projectId}/image`, image);
    expect(project.json().imageUrl).toMatch(/^\/api\/files\/[0-9a-f-]{36}\?v=/);
    expect((await download(client, project.json().imageUrl)).statusCode).toBe(200);
    expect((await upload(admin, "PUT", `/api/projects/${projectId}/image`, image)).statusCode).toBe(
      403,
    );
  });
});

describe("downloads", () => {
  it("follow the phase's visibility (W-13)", async () => {
    const draft = await newPhase(manager, { publishNow: false });
    const [file] = (await upload(manager, "POST", phaseFiles(draft, "team"), pdf())).json()
      .teamFiles;
    expect((await download(manager, file.url)).statusCode).toBe(200);
    expect((await download(admin, file.url)).statusCode).toBe(404);
    expect((await download(client, file.url)).statusCode).toBe(404);
  });

  it("give clients a live phase's cover and client files, never team files or the gallery", async () => {
    const live = await newPhase(manager);
    const forClient = (await upload(manager, "POST", phaseFiles(live, "client"), pdf())).json()
      .clientFiles[0];
    const forTeam = (await upload(manager, "POST", phaseFiles(live, "team"), pdf())).json()
      .teamFiles[0];
    const picture = (
      await upload(manager, "POST", phaseFiles(live, "gallery"), {
        name: "g.png",
        type: "image/png",
        content: await png(),
      })
    ).json().gallery[0];
    expect((await download(client, forClient.url)).statusCode).toBe(200);
    expect((await download(client, forTeam.url)).statusCode).toBe(404);
    expect((await download(client, picture.url)).statusCode).toBe(404);

    const later = await newPhase(manager, { publishNow: false, date: "2099-01-01" });
    const scheduled = (await upload(manager, "POST", phaseFiles(later, "client"), pdf())).json()
      .clientFiles[0];
    expect((await download(client, scheduled.url)).statusCode).toBe(404);
  });

  it("give clients a live phase's pictures for them, shown inline", async () => {
    const live = await newPhase(manager);
    const res = await upload(manager, "POST", phaseFiles(live, "client_images"), {
      name: "mock.png",
      type: "image/png",
      content: await png(),
    });
    const [picture] = res.json().clientImages;
    expect(picture).toMatchObject({ name: "mock.webp", contentType: "image/webp" });
    const got = await download(client, picture.url);
    expect(got.statusCode).toBe(200);
    expect(got.headers["content-disposition"]).toMatch(/^inline;/);
    const seen = (await f.call(client, "GET", `/api/projects/${projectId}/phases/${live}`)).json();
    expect(seen.clientImages.map((file: { id: string }) => file.id)).toEqual([picture.id]);
    expect(
      (await upload(manager, "POST", phaseFiles(live, "client_images"), pdf())).statusCode,
    ).toBe(415);
  });

  it("answer the same 404 for a missing, malformed or other client's file", async () => {
    const blue = await newProject(f.blueDune);
    const phaseId = await newPhase(director, {}, blue);
    const file = (await upload(director, "POST", phaseFiles(phaseId, "client", blue), pdf())).json()
      .clientFiles[0];
    for (const url of [file.url, `/api/files/${crypto.randomUUID()}`, "/api/files/nope"]) {
      expect((await download(client, url)).statusCode).toBe(404);
    }
  });
});

describe("files and the client's lock (W-08)", () => {
  it("a file for the client keeps the project with its client", async () => {
    const project = await newProject();
    const phaseId = await newPhase(manager, { publishNow: false }, project);
    await upload(manager, "POST", phaseFiles(phaseId, "client", project), pdf());
    const current = (await f.call(director, "GET", `/api/projects/${project}`)).json();
    expect(current.clientLocked).toBe(true);
    const move = await f.call(director, "PATCH", `/api/projects/${project}`, {
      ...projectBody(f.blueDune),
      version: current.version,
    });
    expect(move.statusCode).toBe(409);
  });
});

describe("erasing", () => {
  it("a project or its client takes the stored objects with it (D-03, F-04)", async () => {
    const project = await newProject();
    const phaseId = await newPhase(manager, {}, project);
    const [file] = (
      await upload(manager, "POST", phaseFiles(phaseId, "team", project), pdf())
    ).json().teamFiles;
    const key = (await keyOf(file.id))!;
    await f.call(director, "DELETE", `/api/projects/${project}`, { confirm: "DELETE" });
    expect(await testApp.store.get(key)).toBeNull();

    const blueProject = await newProject(f.blueDune);
    const bluePhase = await newPhase(director, {}, blueProject);
    const [blueFile] = (
      await upload(director, "POST", phaseFiles(bluePhase, "client", blueProject), pdf())
    ).json().clientFiles;
    const blueKey = (await keyOf(blueFile.id))!;
    const removed = await f.call(director, "DELETE", `/api/clients/${f.blueDune}`, {
      confirm: "DELETE",
      ownerEmail: "blue-dune@acme.test",
    });
    expect(removed.statusCode).toBe(204);
    expect(await testApp.store.get(blueKey)).toBeNull();
  });
});
