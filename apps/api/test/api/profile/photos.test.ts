import { afterAll, beforeAll, describe, expect, it } from "vitest";
import sharp from "sharp";
import { multipartFile } from "../support/multipart";
import { signInAs } from "../support/people";
import { hostOf, originOf, signIn, startTestApp, type TestApp } from "../support/test-app";

let testApp: TestApp;
let owner: string;
let teammate: string;

beforeAll(async () => {
  testApp = await startTestApp();
  owner = await signInAs(testApp.app, "client");
  teammate = await signIn(testApp.app, "acme", undefined, "teammate@acme.test");
}, 120_000);

afterAll(async () => {
  await testApp?.close();
});

const png = () =>
  sharp({ create: { width: 800, height: 800, channels: 3, background: "#cc3366" } })
    .png()
    .toBuffer();

async function upload(cookie: string, content: Buffer, type = "image/png", subdomain = "acme") {
  const body = multipartFile("photo", { name: "me.png", type, content });
  return testApp.app.inject({
    method: "PUT",
    url: "/api/me/photo",
    payload: body.payload,
    headers: {
      host: hostOf(subdomain),
      origin: originOf(subdomain),
      cookie,
      "content-type": body.contentType,
    },
  });
}

const get = (cookie: string, url: string, subdomain = "acme") =>
  testApp.app.inject({ method: "GET", url, headers: { host: hostOf(subdomain), cookie } });

describe("a profile photo", () => {
  it("lets a director upload their own photo", async () => {
    const director = await signIn(testApp.app, "acme");
    const res = await upload(director, await png());
    expect(res.statusCode).toBe(200);
    expect((await get(director, res.json().photoUrl)).statusCode).toBe(200);
  });
  it("is re-encoded, stored and served from a URL that carries its hash", async () => {
    const res = await upload(owner, await png());
    expect(res.statusCode).toBe(200);
    const { photoUrl } = res.json();
    expect(photoUrl).toMatch(/^\/api\/people\/[0-9a-f-]{36}\/photo\?v=[0-9a-f]{16}$/);

    const served = await get(owner, photoUrl);
    expect(served.statusCode).toBe(200);
    expect(served.headers["content-type"]).toBe("image/webp");
    expect(served.headers["cache-control"]).toContain("immutable");
    expect((await sharp(served.rawPayload).metadata()).width).toBe(512);

    const me = (await get(owner, "/api/me/profile")).json();
    expect(me.photoUrl).toBe(photoUrl);
  });

  it("is seen by the company's own people and by staff, not by another client", async () => {
    const { photoUrl } = (await upload(owner, await png())).json();
    expect((await get(teammate, photoUrl)).statusCode).toBe(200);
    expect((await get(await signIn(testApp.app, "acme"), photoUrl)).statusCode).toBe(200);
    const otherClient = await signIn(testApp.app, "acme", undefined, "blue-dune@acme.test");
    expect((await get(otherClient, photoUrl)).statusCode).toBe(404);
  });

  it("refuses something that isn't a JPG, PNG or WEBP, whatever it claims to be", async () => {
    const res = await upload(owner, Buffer.from("GIF89a not really"), "image/png");
    expect(res.statusCode).toBe(415);
    expect(res.json().error.code).toBe("unsupported_media_type");
  });

  it("refuses a file over 5 MB", async () => {
    const res = await upload(owner, Buffer.alloc(5 * 1024 * 1024 + 10, 1));
    expect(res.statusCode).toBe(413);
  });

  it("can be removed", async () => {
    const { photoUrl } = (await upload(teammate, await png())).json();
    const res = await testApp.app.inject({
      method: "DELETE",
      url: "/api/me/photo",
      headers: { host: hostOf("acme"), origin: originOf("acme"), cookie: teammate },
    });
    expect(res.json()).toEqual({ photoUrl: null });
    expect((await get(teammate, photoUrl)).statusCode).toBe(404);
  });

  it("is never served on another agency's host", async () => {
    const { photoUrl } = (await upload(owner, await png())).json();
    const betaDirector = await signIn(testApp.app, "beta");
    expect((await get(betaDirector, photoUrl, "beta")).statusCode).toBe(404);
  });
});
