import { afterAll, beforeAll, expect, it } from "vitest";
import type { LibraryPage } from "@cpsdesk/contracts";
import { EVERYONE, PRIVATE, uploader } from "../support/library-fixtures";
import { projectFixtures, type ProjectFixtures } from "../support/project-fixtures";
import { signIn, startTestApp, type TestApp } from "../support/test-app";

let testApp: TestApp;
let f: ProjectFixtures;
let director: string;
let colleague: string;

const list = async (cookie: string, query = ""): Promise<LibraryPage> =>
  (await f.call(cookie, "GET", `/api/library/files${query}`)).json();

beforeAll(async () => {
  testApp = await startTestApp({ s3: true });
  f = await projectFixtures(testApp);
  director = await signIn(testApp.app, "acme");
  colleague = (await f.staff("admin", "Colin Colleague")).cookie;
  const { upload } = uploader(testApp);
  await upload(director, { name: "draft.pdf" });
  await upload(director, { name: "handbook.pdf", team: EVERYONE });
  const brief = await upload(director, { name: "brief.pdf" });
  const audience = { team: PRIVATE, clientIds: [f.northwind] };
  const shared = await f.call(director, "PUT", `/api/library/files/${brief.id}/audience`, audience);
  expect(shared.statusCode).toBe(200);
}, 240_000);

afterAll(async () => {
  await f?.close();
  await testApp?.close();
});

it("counts who can see each file, for the person looking", async () => {
  expect((await list(director)).counts).toEqual({
    private: 1,
    team: 1,
    clients: 1,
    from_team: 0,
  });
  expect((await list(colleague)).counts).toEqual({
    private: 0,
    team: 0,
    clients: 0,
    from_team: 1,
  });
});

it("keeps every figure when one is chosen, and follows the search", async () => {
  const chosen = await list(director, "?status=team");
  expect(chosen.items.map(({ name }) => name)).toEqual(["handbook.pdf"]);
  expect(chosen.counts).toMatchObject({ private: 1, team: 1, clients: 1 });
  expect((await list(director, "?q=brief")).counts).toEqual({
    private: 0,
    team: 0,
    clients: 1,
    from_team: 0,
  });
});
