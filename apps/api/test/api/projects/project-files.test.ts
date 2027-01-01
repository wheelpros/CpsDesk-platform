import { describe, expect, it } from "vitest";
import sharp from "sharp";
import { projectBody } from "../support/project-fixtures";
import { ZIP } from "../support/file-samples";
import { projectFileFixture, PDF, png, pdf } from "./project-file-fixture";

const fixture = projectFileFixture();

describe("phase documents", () => {
  it("are stored in S3 and download as attachments with the type read from the bytes", async () => {
    const { f, manager, projectId, newPhase, phaseFiles, files } = fixture();
    const phaseId = await newPhase(manager);
    const res = await files.upload(manager, "POST", phaseFiles(phaseId, "team"), pdf("تقرير.pdf"));
    expect(res.statusCode).toBe(201);
    const [file] = res.json().teamFiles;
    expect(file).toMatchObject({
      name: "تقرير.pdf",
      contentType: "application/pdf",
      sizeBytes: PDF.length,
    });
    expect(
      (await files.keyOf(file.id))!.startsWith(
        `agencies/${f.acmeId}/projects/${projectId}/phases/${phaseId}/`,
      ),
    ).toBe(true);

    const got = await files.download(manager, file.url);
    expect(got.statusCode).toBe(200);
    expect(got.rawPayload).toEqual(PDF);
    expect(got.headers["content-type"]).toBe("application/pdf");
    expect(got.headers["content-disposition"]).toMatch(
      /^attachment; filename=".*\.pdf"; filename\*=UTF-8''/,
    );
    expect(got.headers["content-security-policy"]).toBe("default-src 'none'; sandbox");
  });

  it("can be a zip, kept as it is and never shown inline", async () => {
    const { manager, newPhase, phaseFiles, files } = fixture();
    const phaseId = await newPhase(manager);
    const zip = { name: "brand assets.zip", type: "application/zip", content: ZIP };
    const res = await files.upload(manager, "POST", phaseFiles(phaseId, "client"), zip);
    expect(res.statusCode, res.body).toBe(201);
    const [file] = res.json().clientFiles;
    expect(file).toMatchObject({ name: "brand assets.zip", contentType: "application/zip" });

    const got = await files.download(manager, file.url);
    expect(got.rawPayload).toEqual(ZIP);
    expect(got.headers["content-disposition"]).toMatch(/^attachment/);
  });

  it("refuse bytes that aren't what they claim, and anything too big", async () => {
    const { f, manager, newPhase, phaseFiles, files } = fixture();
    const phaseId = await newPhase(manager);
    const html = {
      name: "invoice.pdf",
      type: "application/pdf",
      content: Buffer.from("<script>alert(1)</script>"),
    };
    expect(
      (await files.upload(manager, "POST", phaseFiles(phaseId, "client"), html)).statusCode,
    ).toBe(415);
    const huge = { ...pdf(), content: Buffer.concat([PDF, Buffer.alloc(8 * 1024 * 1024)]) };
    expect(
      (await files.upload(manager, "POST", phaseFiles(phaseId, "team"), huge)).statusCode,
    ).toBe(413);
    expect(
      (await f.call(manager, "POST", `${phaseFiles(phaseId, "team")}`.replace("team", "secret")))
        .statusCode,
    ).toBe(400);
  });

  it("hold five to a list", async () => {
    const { manager, newPhase, phaseFiles, files } = fixture();
    const phaseId = await newPhase(manager);
    for (let i = 1; i <= 5; i++) {
      expect(
        (await files.upload(manager, "POST", phaseFiles(phaseId, "team"), pdf(`${i}.pdf`)))
          .statusCode,
      ).toBe(201);
    }
    expect(
      (await files.upload(manager, "POST", phaseFiles(phaseId, "team"), pdf("6.pdf"))).statusCode,
    ).toBe(409);
    expect(
      (await files.upload(manager, "POST", phaseFiles(phaseId, "client"), pdf())).statusCode,
    ).toBe(201);
  });

  it("are changed by a teammate only in the lists they were given, until the phase is live", async () => {
    const { manager, admin, adminId, newPhase, phaseFiles, files, f, projectId } = fixture();
    const teammates = [{ userId: adminId, inputs: ["team"] }];
    const phaseId = await newPhase(manager, { publishNow: false, teammates });
    const added = await files.upload(admin, "POST", phaseFiles(phaseId, "team"), pdf());
    expect(added.statusCode, added.body).toBe(201);
    const theirs = await files.upload(manager, "POST", phaseFiles(phaseId, "client"), pdf());
    expect(
      (await files.upload(admin, "POST", phaseFiles(phaseId, "client"), pdf())).statusCode,
    ).toBe(403);

    const remove = (fileId: string) =>
      f.call(admin, "DELETE", `/api/projects/${projectId}/phases/${phaseId}/files/${fileId}`);
    expect((await remove(theirs.json().clientFiles[0].id)).statusCode).toBe(403);
    expect((await remove(crypto.randomUUID())).statusCode).toBe(404);
    expect((await remove(added.json().teamFiles[0].id)).statusCode).toBe(200);

    const live = await newPhase(manager, { teammates });
    expect((await files.upload(admin, "POST", phaseFiles(live, "team"), pdf())).statusCode).toBe(
      409,
    );
  });

  it("are changed only by whoever may edit the phase", async () => {
    const { manager, admin, client, newPhase, phaseFiles, files } = fixture();
    const phaseId = await newPhase(manager);
    expect((await files.upload(admin, "POST", phaseFiles(phaseId, "team"), pdf())).statusCode).toBe(
      403,
    );
    expect(
      (await files.upload(client, "POST", phaseFiles(phaseId, "team"), pdf())).statusCode,
    ).toBe(403);
  });

  it("preserve a file when removal is forbidden or the phase belongs to a different project", async () => {
    const { f, manager, admin, projectId, newProject, newPhase, phaseFiles, files } = fixture();
    const phaseId = await newPhase(manager);
    const [file] = (await files.upload(manager, "POST", phaseFiles(phaseId, "team"), pdf())).json()
      .teamFiles;
    const removal = (project: string) =>
      `/api/projects/${project}/phases/${phaseId}/files/${file.id}`;
    expect((await f.call(admin, "DELETE", removal(projectId))).statusCode).toBe(403);
    const otherProject = await newProject();
    expect((await f.call(manager, "DELETE", removal(otherProject))).statusCode).toBe(404);
    const wrongPhase = await files.upload(
      manager,
      "POST",
      phaseFiles(phaseId, "team", otherProject),
      pdf(),
    );
    expect(wrongPhase.statusCode).toBe(404);
    expect((await files.download(manager, file.url)).rawPayload).toEqual(PDF);
  });

  it("leave S3 when removed", async () => {
    const { testApp, f, manager, projectId, newPhase, phaseFiles, files } = fixture();
    const phaseId = await newPhase(manager);
    const [file] = (await files.upload(manager, "POST", phaseFiles(phaseId, "team"), pdf())).json()
      .teamFiles;
    const key = (await files.keyOf(file.id))!;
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
    const { f, director, admin, newProject, files } = fixture();
    const id = await newProject();
    const path = `/api/projects/${id}/image`;
    const image = { name: "cover.png", type: "image/png", content: await png() };
    const uploaded = await files.upload(director, "PUT", path, image);
    expect(uploaded.statusCode).toBe(200);
    const url = uploaded.json().imageUrl;
    expect((await f.call(admin, "DELETE", path)).statusCode).toBe(403);
    const missing = "/api/projects/00000000-0000-4000-8000-000000000000/image";
    expect((await f.call(director, "DELETE", missing)).statusCode).toBe(404);
    expect((await files.download(director, url)).statusCode).toBe(200);
    const removed = await f.call(director, "DELETE", path);
    expect(removed.statusCode).toBe(200);
    expect(removed.json().imageUrl).toBeNull();
    expect((await files.download(director, url)).statusCode).toBe(404);
  });

  it("are re-encoded and show inline", async () => {
    const { manager, newPhase, phaseFiles, files } = fixture();
    const phaseId = await newPhase(manager);
    const res = await files.upload(manager, "POST", phaseFiles(phaseId, "gallery"), {
      name: "shot.png",
      type: "image/png",
      content: await png(),
    });
    const [picture] = res.json().gallery;
    expect(picture).toMatchObject({ name: "shot.webp", contentType: "image/webp" });
    const got = await files.download(manager, picture.url);
    expect(got.headers["content-disposition"]).toMatch(/^inline;/);
    expect((await sharp(got.rawPayload).metadata()).format).toBe("webp");
    const pdfAsImage = await files.upload(manager, "POST", phaseFiles(phaseId, "gallery"), pdf());
    expect(pdfAsImage.statusCode).toBe(415);
  });

  it("replace the phase's cover and the project's image, removing the old object", async () => {
    const { f, director, manager, admin, client, projectId, newPhase, files } = fixture();
    const phaseId = await newPhase(manager);
    const cover = `/api/projects/${projectId}/phases/${phaseId}/cover`;
    const image = { name: "c.png", type: "image/png", content: await png() };
    const first = (await files.upload(manager, "PUT", cover, image)).json().cover;
    const second = (await files.upload(manager, "PUT", cover, image)).json().cover;
    expect(second.id).not.toBe(first.id);
    expect(await files.keyOf(first.id)).toBeUndefined();
    expect((await files.download(manager, first.url)).statusCode).toBe(404);
    expect((await f.call(manager, "DELETE", cover)).json().cover).toBeNull();

    const project = await files.upload(director, "PUT", `/api/projects/${projectId}/image`, image);
    expect(project.json().imageUrl).toMatch(/^\/api\/files\/[0-9a-f-]{36}\?v=/);
    expect((await files.download(client, project.json().imageUrl)).statusCode).toBe(200);
    expect(
      (await files.upload(admin, "PUT", `/api/projects/${projectId}/image`, image)).statusCode,
    ).toBe(403);
  });
});

describe("downloads", () => {
  it("follow the phase's visibility (W-13)", async () => {
    const { manager, admin, client, newPhase, phaseFiles, files } = fixture();
    const draft = await newPhase(manager, { publishNow: false });
    const [file] = (await files.upload(manager, "POST", phaseFiles(draft, "team"), pdf())).json()
      .teamFiles;
    expect((await files.download(manager, file.url)).statusCode).toBe(200);
    expect((await files.download(admin, file.url)).statusCode).toBe(404);
    expect((await files.download(client, file.url)).statusCode).toBe(404);
  });

  it("give clients a live phase's cover and client files, never team files or the gallery", async () => {
    const { manager, client, newPhase, phaseFiles, files } = fixture();
    const live = await newPhase(manager);
    const forClient = (
      await files.upload(manager, "POST", phaseFiles(live, "client"), pdf())
    ).json().clientFiles[0];
    const forTeam = (await files.upload(manager, "POST", phaseFiles(live, "team"), pdf())).json()
      .teamFiles[0];
    const picture = (
      await files.upload(manager, "POST", phaseFiles(live, "gallery"), {
        name: "g.png",
        type: "image/png",
        content: await png(),
      })
    ).json().gallery[0];
    expect((await files.download(client, forClient.url)).statusCode).toBe(200);
    expect((await files.download(client, forTeam.url)).statusCode).toBe(404);
    expect((await files.download(client, picture.url)).statusCode).toBe(404);

    const later = await newPhase(manager, { publishNow: false, date: "2099-01-01" });
    const scheduled = (
      await files.upload(manager, "POST", phaseFiles(later, "client"), pdf())
    ).json().clientFiles[0];
    expect((await files.download(client, scheduled.url)).statusCode).toBe(404);
  });

  it("give clients a live phase's pictures for them, shown inline", async () => {
    const { f, manager, client, projectId, newPhase, phaseFiles, files } = fixture();
    const live = await newPhase(manager);
    const res = await files.upload(manager, "POST", phaseFiles(live, "client_images"), {
      name: "mock.png",
      type: "image/png",
      content: await png(),
    });
    const [picture] = res.json().clientImages;
    expect(picture).toMatchObject({ name: "mock.webp", contentType: "image/webp" });
    const got = await files.download(client, picture.url);
    expect(got.statusCode).toBe(200);
    expect(got.headers["content-disposition"]).toMatch(/^inline;/);
    const seen = (await f.call(client, "GET", `/api/projects/${projectId}/phases/${live}`)).json();
    expect(seen.clientImages.map((file: { id: string }) => file.id)).toEqual([picture.id]);
    expect(
      (await files.upload(manager, "POST", phaseFiles(live, "client_images"), pdf())).statusCode,
    ).toBe(415);
  });

  it("answer the same 404 for a missing, malformed or other client's file", async () => {
    const { f, director, client, newProject, newPhase, phaseFiles, files } = fixture();
    const blue = await newProject(f.blueDune);
    const phaseId = await newPhase(director, {}, blue);
    const file = (
      await files.upload(director, "POST", phaseFiles(phaseId, "client", blue), pdf())
    ).json().clientFiles[0];
    for (const url of [file.url, `/api/files/${crypto.randomUUID()}`, "/api/files/nope"]) {
      expect((await files.download(client, url)).statusCode).toBe(404);
    }
  });
});

describe("files and the client's lock (W-08)", () => {
  it("a file for the client keeps the project with its client", async () => {
    const { f, director, manager, newProject, newPhase, phaseFiles, files } = fixture();
    const project = await newProject();
    const phaseId = await newPhase(manager, { publishNow: false }, project);
    await files.upload(manager, "POST", phaseFiles(phaseId, "client", project), pdf());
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
    const { testApp, f, director, manager, newProject, newPhase, phaseFiles, files } = fixture();
    const project = await newProject();
    const phaseId = await newPhase(manager, {}, project);
    const [file] = (
      await files.upload(manager, "POST", phaseFiles(phaseId, "team", project), pdf())
    ).json().teamFiles;
    const key = (await files.keyOf(file.id))!;
    await f.call(director, "DELETE", `/api/projects/${project}`, { confirm: "DELETE" });
    expect(await testApp.store.get(key)).toBeNull();

    const blueProject = await newProject(f.blueDune);
    const bluePhase = await newPhase(director, {}, blueProject);
    const [blueFile] = (
      await files.upload(director, "POST", phaseFiles(bluePhase, "client", blueProject), pdf())
    ).json().clientFiles;
    const blueKey = (await files.keyOf(blueFile.id))!;
    const removed = await f.call(director, "DELETE", `/api/clients/${f.blueDune}`, {
      confirm: "DELETE",
      ownerEmail: "blue-dune@acme.test",
    });
    expect(removed.statusCode).toBe(204);
    expect(await testApp.store.get(blueKey)).toBeNull();
  });
});
