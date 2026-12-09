import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { DEMO_PASSWORD } from "@cpsdesk/db";
import { multipartFile } from "../support/multipart";
import { caller, signInAs } from "../support/people";
import { hostOf, originOf, signIn, startTestApp, type TestApp } from "../support/test-app";

let testApp: TestApp;
let call: ReturnType<typeof caller>;
let director: string;
let admin: string;
let client: string;
let teammate: string;

beforeAll(async () => {
  testApp = await startTestApp();
  call = caller(testApp.app);
  [director, admin, client, teammate] = await Promise.all([
    signInAs(testApp.app, "director"),
    signInAs(testApp.app, "admin"),
    signInAs(testApp.app, "client"),
    signIn(testApp.app, "acme", DEMO_PASSWORD, "teammate@acme.test"),
  ]);
}, 120_000);

afterAll(async () => {
  await testApp?.close();
});

const announcement = (extra: object = {}) => ({
  audience: "clients",
  everyone: true,
  title: "Office closed on 25 December",
  body: "Our office will be closed.\nMeetings move to the 28th.",
  eventDate: "2026-12-25",
  email: false,
  ...extra,
});

const send = (cookie: string, body: object) => call(cookie, "POST", "/api/announcements", body);
const latestNotice = async (cookie: string) =>
  (await call(cookie, "GET", "/api/notifications")).json().items[0];

describe("sending an announcement", () => {
  it("reaches every client's owner, who can open it, and not their teammates", async () => {
    const sent = await send(director, announcement());
    expect(sent.statusCode).toBe(201);
    const { id, recipients } = sent.json();
    expect(recipients).toBeGreaterThan(0);

    expect(await latestNotice(client)).toMatchObject({
      type: "announcements.sent",
      target: { type: "announcement", id },
      params: { title: "Office closed on 25 December" },
    });
    const opened = (await call(client, "GET", `/api/announcements/${id}`)).json();
    expect(opened).toMatchObject({
      title: "Office closed on 25 December",
      eventDate: "2026-12-25",
      imageUrl: null,
      sentBy: expect.any(String),
    });
    expect((await call(teammate, "GET", `/api/announcements/${id}`)).statusCode).toBe(403);
  });

  it("goes only to the people chosen, and stays hidden from the rest", async () => {
    const me = (await call(admin, "GET", "/api/auth/me")).json();
    const options = (
      await call(director, "GET", "/api/announcements/recipients?audience=team")
    ).json();
    expect(options.items.map((o: { id: string }) => o.id)).toContain(me.id);

    const { id } = (
      await send(
        director,
        announcement({ audience: "team", everyone: false, recipientIds: [me.id] }),
      )
    ).json();
    expect((await call(admin, "GET", `/api/announcements/${id}`)).statusCode).toBe(200);
    expect((await call(client, "GET", `/api/announcements/${id}`)).statusCode).toBe(404);
    expect((await call(director, "GET", `/api/announcements/${id}`)).statusCode).toBe(200);
  });

  it("emails recipients when asked", async () => {
    const before = testApp.mail.sent.length;
    await send(director, announcement({ email: true, title: "Emailed news" }));
    await testApp.mailSettled();
    const mails = testApp.mail.sent.slice(before);
    expect(mails.map((mail) => mail.to)).toContain("client@acme.test");
    expect(mails[0]!.subject).toContain("Emailed news");
  });

  it("needs the permission, a message, and someone to send to", async () => {
    expect((await send(admin, announcement())).statusCode).toBe(403);
    expect((await send(client, announcement())).statusCode).toBe(403);
    expect((await send(director, announcement({ body: " " }))).statusCode).toBe(400);
    expect((await send(director, announcement({ everyone: false }))).statusCode).toBe(400);
    const nobody = announcement({ everyone: false, recipientIds: [crypto.randomUUID()] });
    expect((await send(director, nobody)).statusCode).toBe(409);
  });
});

describe("an announcement's picture", () => {
  const upload = async (cookie: string, id: string) => {
    const content = await sharp({
      create: { width: 40, height: 20, channels: 3, background: "#0055aa" },
    })
      .png()
      .toBuffer();
    const { payload, contentType } = multipartFile("image", {
      name: "notice.png",
      type: "image/png",
      content,
    });
    return testApp.app.inject({
      method: "PUT",
      url: `/api/announcements/${id}/image`,
      payload,
      headers: {
        host: hostOf("acme"),
        origin: originOf("acme"),
        cookie,
        "content-type": contentType,
      },
    });
  };

  it("is added once by the sender and shown to recipients as WebP", async () => {
    const { id } = (await send(director, announcement())).json();
    const added = await upload(director, id);
    expect(added.statusCode).toBe(200);
    expect(added.json().imageUrl).toBe(`/api/announcements/${id}/image`);
    expect((await upload(director, id)).statusCode).toBe(409);

    const image = await call(client, "GET", `/api/announcements/${id}/image`);
    expect(image.statusCode).toBe(200);
    expect(image.headers["content-type"]).toBe("image/webp");
  });
});
