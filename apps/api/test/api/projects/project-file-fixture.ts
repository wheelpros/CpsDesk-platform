import sharp from "sharp";
import { afterAll, beforeAll } from "vitest";
import { eq, storedFiles, users, withTenant } from "@cpsdesk/db";
import { multipartFile } from "../support/multipart";
import { signInAs } from "../support/people";
import { projectBody, projectFixtures, type ProjectFixtures } from "../support/project-fixtures";
import { hostOf, originOf, signIn, startTestApp, type TestApp } from "../support/test-app";

export const PDF = Buffer.from("%PDF-1.7\n1 0 obj << >> endobj\ntrailer << >>\n%%EOF");
export const png = () =>
  sharp({ create: { width: 64, height: 32, channels: 3, background: "#cc3300" } })
    .png()
    .toBuffer();

export const pdf = (name = "brief.pdf") => ({ name, type: "application/pdf", content: PDF });

export function projectFileFixture() {
  let testApp: TestApp;
  let f: ProjectFixtures;
  let director: string;
  let manager: string;
  let admin: string;
  let adminId: string;
  let client: string;
  let projectId: string;

  beforeAll(async () => {
    testApp = await startTestApp({ s3: true });
    f = await projectFixtures(testApp);
    director = await signIn(testApp.app, "acme");
    manager = await signInAs(testApp.app, "account_manager");
    admin = await signInAs(testApp.app, "admin");
    client = await signInAs(testApp.app, "client");
    const [person] = await withTenant(f.owner.db, f.acmeId, (tx) =>
      tx.select({ id: users.id }).from(users).where(eq(users.email, "admin@acme.test")),
    );
    adminId = person!.id;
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
  const download = (cookie: string, url: string) => f.call(cookie, "GET", url);

  const keyOf = async (fileId: string) => {
    const [row] = await withTenant(f.owner.db, f.acmeId, (tx) =>
      tx.select().from(storedFiles).where(eq(storedFiles.id, fileId)),
    );
    return row?.storageKey;
  };

  const files = { upload, download, keyOf };
  return () => ({
    testApp,
    f,
    director,
    manager,
    admin,
    adminId,
    client,
    projectId,
    newProject,
    newPhase,
    phaseFiles,
    files,
  });
}
