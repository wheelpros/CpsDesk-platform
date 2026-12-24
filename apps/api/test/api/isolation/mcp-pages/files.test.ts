import { randomUUID } from "node:crypto";
import { beforeAll, expect, it } from "vitest";
import { fileFoldersOutput, filesOutput } from "@cpsdesk/contracts";
import { uploader } from "../../support/library-fixtures";
import { apply, confirm, prepare, type Send } from "../../support/mcp/changes";
import { discoveredTools } from "../../support/mcp/discovery";
import { pageToolsFixture } from "../../support/mcp/fixture";
import { STALE, allow, read, refused } from "../../support/mcp/page-tools";
import { staffConnection } from "../../support/mcp/staff-reads";
import { staffRecords, type Records } from "../../support/mcp/staff-records";
import { caller, signInAs } from "../../support/people";
import { signIn } from "../../support/test-app";

const fixture = pageToolsFixture();
let director: Send;
let own: Records;
let foreign: Records & { file: string };
let colleague: { id: string; cookie: string };

const upload = (name: string, cookie = fixture().cookie, host = "demo") =>
  uploader(fixture().portal, host).upload(cookie, { name });
const files = async (args: object = {}) =>
  filesOutput.parse(await read(director, "list_files", args));
const fileNamed = async (search: string) => (await files({ search })).items[0]!;

beforeAll(async () => {
  const { portal } = fixture();
  own = await staffRecords(portal, "demo");
  const beta = await signIn(portal.app, "beta");
  foreign = {
    ...(await staffRecords(portal, "beta")),
    file: (await upload("theirs.pdf", beta, "beta")).id,
  };
  const cookie = await signInAs(portal.app, "super_admin", "demo");
  const me = await caller(portal.app, "demo")(cookie, "GET", "/api/auth/me");
  colleague = { cookie, id: me.json().id };
  director = await staffConnection(fixture, ["files:read", "files:write"]);
});

it("lists files without links, and none of another agency's", async () => {
  await upload("brief.pdf");
  const page = await read(director, "list_files");
  expect(JSON.stringify(page)).toContain("brief.pdf");
  expect(JSON.stringify(page)).not.toMatch(/theirs\.pdf|Url|\/api\/|preview/);
  for (const id of [foreign.file, randomUUID(), "bad"]) {
    expect(await files({ folderId: id })).toMatchObject({ total: 0, items: [] });
    expect(await files({ clientId: id })).toMatchObject({ total: 0, items: [] });
  }
});

it("refuses foreign, missing, malformed and colleagues' files alike", async () => {
  const { id: mine } = await upload("mine.pdf");
  const { id: private_ } = await upload("private.pdf", colleague.cookie);
  const clientId = own.clientId;
  const refusals = new Set<string>();
  for (const id of [foreign.file, randomUUID(), "bad", private_]) {
    refusals.add(await refused(director, "update_file", { id, name: "taken.pdf" }));
    refusals.add(await refused(director, "stop_sharing_file", { id, clientId }));
    refusals.add(
      await refused(director, "set_file_team_access", { id, access: "none", userIds: [] }),
    );
    refusals.add(await refused(director, "rename_file_folder", { id, name: "Taken" }));
  }
  refusals.add(
    await refused(director, "share_files", { fileIds: [foreign.file], clientIds: [clientId] }),
  );
  refusals.add(
    await refused(director, "share_files", { fileIds: [mine], clientIds: [foreign.clientId] }),
  );
  refusals.add(
    await refused(director, "set_file_team_access", {
      id: mine,
      access: "people",
      userIds: [foreign.reviewer],
    }),
  );
  expect([...refusals]).toHaveLength(1);
});

it("creates and renames a folder, then moves and renames a file", async () => {
  const folderId = await apply(director, "create_file_folder", { name: "Campaign" });
  await apply(director, "rename_file_folder", { id: folderId, name: "Spring" });
  const { items } = fileFoldersOutput.parse(await read(director, "list_file_folders"));
  expect(items).toContainEqual(expect.objectContaining({ id: folderId, name: "Spring" }));
  const { id } = await upload("plan.pdf");
  const stale = await prepare(director, "update_file", { id, name: "other.pdf" });
  const proof = await prepare(director, "update_file", { id, name: "spring plan.pdf", folderId });
  expect(proof.summary).toContain("Spring");
  await confirm(director, proof);
  expect(await fileNamed("spring plan")).toMatchObject({ id, folder: { id: folderId } });
  expect(await confirm(director, stale)).toMatchObject({ result: { content: [{ text: STALE }] } });
  await refused(director, "update_file", { id, name: "spring plan.exe" });
});

it("shares files with a client by name, once, and stops sharing", async () => {
  const { id } = await upload("poster.pdf");
  const share = { fileIds: [id], clientIds: [own.clientId] };
  const sent = fixture().portal.mail.sent.length;
  const proof = await prepare(director, "share_files", share);
  expect(proof.summary).toContain("poster.pdf");
  expect(fixture().portal.mail.sent).toHaveLength(sent);
  const receipt = await confirm(director, proof);
  expect(await confirm(director, proof)).toEqual(receipt);
  expect((await fileNamed("poster")).clients.map((client) => client.id)).toEqual([own.clientId]);
  await apply(director, "stop_sharing_file", { id, clientId: own.clientId });
  expect((await fileNamed("poster")).clients).toEqual([]);
  await refused(director, "stop_sharing_file", { id, clientId: own.clientId });
});

it("changes which colleagues see a file and leaves its clients alone", async () => {
  await allow(fixture, colleague.id, "pages.files", true);
  const { id } = await upload("notes.pdf");
  await apply(director, "share_files", { fileIds: [id], clientIds: [own.clientId] });
  const args = { id, access: "people", userIds: [colleague.id] };
  await apply(director, "set_file_team_access", args);
  expect(await fileNamed("notes")).toMatchObject({
    team: { access: "people", people: [{ id: colleague.id }] },
    clients: [{ id: own.clientId }],
  });
  await refused(director, "set_file_team_access", { ...args, access: "none" });
});

it("closes with the Files page", async () => {
  await allow(fixture, colleague.id, "pages.files", true);
  const send = await staffConnection(fixture, ["files:read", "files:write"], colleague.cookie);
  const pending = await prepare(send, "create_file_folder", { name: "Mine" });
  await allow(fixture, colleague.id, "pages.files", false);
  expect(await confirm(send, pending)).not.toHaveProperty("result.structuredContent.id");
  const names = (await discoveredTools(send)).map((tool) => tool.name);
  expect(names).not.toContain("list_files");
  expect(names).not.toContain("create_file_folder");
});
