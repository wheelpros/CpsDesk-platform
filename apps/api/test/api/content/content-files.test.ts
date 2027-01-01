import { clientStaff, withTenant } from "@cpsdesk/db";
import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ZIP } from "../support/file-samples";
import { multipartFile } from "../support/multipart";
import { signInAs } from "../support/people";
import { projectFixtures, type ProjectFixtures } from "../support/project-fixtures";
import { hostOf, originOf, signIn, startTestApp, type TestApp } from "../support/test-app";

let testApp: TestApp;
let f: ProjectFixtures;
let director: string;
let client: string;

const png = () =>
  sharp({ create: { width: 64, height: 32, channels: 3, background: "#cc3300" } })
    .png()
    .toBuffer();

beforeAll(async () => {
  testApp = await startTestApp({ s3: true });
  f = await projectFixtures(testApp);
  director = await signIn(testApp.app, "acme");
  client = await signInAs(testApp.app, "client");
}, 240_000);

afterAll(async () => {
  await f?.close();
  await testApp?.close();
});

async function newPost(overrides: Record<string, unknown> = {}) {
  const res = await f.call(director, "POST", "/api/content", {
    title: "Team images post",
    clientId: f.northwind,
    platform: "Instagram",
    type: "social",
    shape: "square",
    caption: "<p>Hello</p>",
    link: null,
    priority: "medium",
    dueDate: null,
    notes: null,
    date: null,
    time: null,
    publishNow: true,
    teammates: [],
    ...overrides,
  });
  return res.json().id as string;
}

const uploadImage = async (postId: string, kind: string, name = "mood.png", cookie = director) =>
  uploadFile(postId, kind, { name, type: "image/png", content: await png() }, cookie);

function uploadFile(
  postId: string,
  kind: string,
  file: { name: string; type: string; content: Buffer },
  cookie = director,
) {
  const { payload, contentType } = multipartFile("file", file);
  return testApp.app.inject({
    method: "POST",
    url: `/api/content/${postId}/files?kind=${kind}`,
    payload,
    headers: {
      host: hostOf("acme"),
      origin: originOf("acme"),
      cookie,
      "content-type": contentType,
    },
  });
}

describe("a teammate's files", () => {
  it("go only into the lists they were given, until the post is out", async () => {
    const maker = await f.staff("admin", "Image Maker");
    const teammates = [{ userId: maker.id, inputs: ["image"] }];
    const place = { agencyId: f.acmeId, clientAccountId: f.northwind, userId: maker.id };
    await withTenant(f.owner.db, f.acmeId, (tx) => tx.insert(clientStaff).values(place));
    const postId = await newPost({ publishNow: false, teammates });
    const added = await uploadImage(postId, "image", "one.png", maker.cookie);
    expect(added.statusCode, added.body).toBe(201);
    expect((await uploadImage(postId, "team_image", "two.png", maker.cookie)).statusCode).toBe(403);

    const theirs = (await uploadImage(postId, "team_image")).json().teamImages[0].id;
    const remove = (fileId: string) =>
      f.call(maker.cookie, "DELETE", `/api/content/${postId}/files/${fileId}`);
    expect((await remove(theirs)).statusCode).toBe(403);
    expect((await remove(crypto.randomUUID())).statusCode).toBe(404);
    expect((await remove(added.json().images[0].id)).statusCode).toBe(200);

    const live = await newPost({ teammates });
    expect((await uploadImage(live, "image", "late.png", maker.cookie)).statusCode).toBe(409);
  });
});

describe("a post's files", () => {
  it("can be a zip, which the client downloads as it was sent", async () => {
    const postId = await newPost();
    const zip = { name: "brand assets.zip", type: "application/zip", content: ZIP };
    const res = await uploadFile(postId, "client", zip);
    expect(res.statusCode, res.body).toBe(201);
    const [file] = res.json().clientFiles;
    expect(file).toMatchObject({ name: "brand assets.zip", contentType: "application/zip" });

    const got = await f.call(client, "GET", file.url);
    expect(got.rawPayload).toEqual(ZIP);
    expect(got.headers["content-disposition"]).toMatch(/^attachment/);

    const program = { ...zip, name: "setup.zip", content: Buffer.from([0x4d, 0x5a, 0x90, 0x00]) };
    expect((await uploadFile(postId, "client", program)).statusCode).toBe(415);
  });
});

describe("team images", () => {
  it("are re-encoded, kept apart from the post's images, and never reach the client", async () => {
    const postId = await newPost();
    const res = await uploadImage(postId, "team_image");
    expect(res.statusCode).toBe(201);
    const post = res.json();
    expect(post.images).toEqual([]);
    expect(post.teamImages).toHaveLength(1);
    expect(post.teamImages[0]).toMatchObject({ name: "mood.webp", contentType: "image/webp" });

    const fileUrl = `/api/content/files/${post.teamImages[0].id}`;
    const staff = await f.call(director, "GET", fileUrl);
    expect(staff.statusCode).toBe(200);
    expect(staff.headers["content-disposition"]).toMatch(/^inline/);
    expect((await f.call(client, "GET", fileUrl)).statusCode).toBe(404);
    const seen = (await f.call(client, "GET", `/api/content/${postId}`)).json();
    expect(seen.teamImages).toBeUndefined();
  });

  it("hold four a post", async () => {
    const postId = await newPost();
    for (let n = 0; n < 4; n++) {
      expect((await uploadImage(postId, "team_image", `${n}.png`)).statusCode).toBe(201);
    }
    expect((await uploadImage(postId, "team_image", "extra.png")).statusCode).toBe(409);
  });
});
