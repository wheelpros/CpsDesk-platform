import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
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

async function newPost() {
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
  });
  return res.json().id as string;
}

async function uploadImage(postId: string, kind: string, name = "mood.png") {
  const { payload, contentType } = multipartFile("file", {
    name,
    type: "image/png",
    content: await png(),
  });
  return testApp.app.inject({
    method: "POST",
    url: `/api/content/${postId}/files?kind=${kind}`,
    payload,
    headers: {
      host: hostOf("acme"),
      origin: originOf("acme"),
      cookie: director,
      "content-type": contentType,
    },
  });
}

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
