import { describe, expect, it } from "vitest";
import { apiErrorSchema, meetingSchema } from "@cpsdesk/contracts";
import { signInAs } from "../support/people";
import { meetingFixture } from "./meeting-fixture";

const fixture = meetingFixture();

describe("answering and cancelling", () => {
  it("validates the request before any write and exposes only the public error contract", async () => {
    const { f, manager, director, admin, booking } = fixture();
    const created = await f.call(manager, "POST", "/api/meetings", booking({ mode: "proposal" }));
    expect(created.statusCode).toBe(201);
    const path = `/api/meetings/${created.json().id}`;
    const original = (await f.call(manager, "GET", path)).json();
    expect(original).toStrictEqual(meetingSchema.parse(original));
    const marker = "private-test-note";
    const invalid = await f.call(manager, "POST", `${path}/answer`, {
      answer: marker,
      message: marker,
      version: 1,
    });
    const denied = await f.call(admin, "POST", `${path}/cancel`, { version: 1, reason: marker });
    const hidden = await f.call(director, "GET", path);
    const missing = await f.call(manager, "GET", `/api/meetings/${crypto.randomUUID()}`);
    for (const [response, status, code] of [
      [invalid, 400, "bad_request"],
      [denied, 403, "forbidden"],
      [hidden, 404, "not_found"],
      [missing, 404, "not_found"],
    ] as const) {
      expect(response.statusCode).toBe(status);
      expect(response.headers["content-type"]).toContain("application/json");
      const body = response.json();
      expect(body).toStrictEqual(apiErrorSchema.parse(body));
      expect(body.error.code).toBe(code);
      expect(response.body).not.toContain(marker);
      expect(response.body).not.toContain(original.topic);
    }
    expect(hidden.json()).toEqual(missing.json());
    expect((await f.call(manager, "GET", path)).json()).toEqual(original);
  });

  it("keeps a proposal pending and silent until the other side answers the current version", async () => {
    const { testApp, f, manager, booking } = fixture();
    const client = await signInAs(testApp.app, "client");
    const created = await f.call(manager, "POST", "/api/meetings", booking({ mode: "proposal" }));
    expect(created.statusCode).toBe(201);
    const id = created.json().id;
    const url = `/api/my-meetings/${id}`;
    const original = (await f.call(client, "GET", url)).json();
    expect(original).toMatchObject({ status: "pending", version: 1 });
    await testApp.mailSettled();
    const before = testApp.mail.sent.length;
    const decline = { answer: "decline", message: "Please reschedule", version: 1 };

    const own = await f.call(manager, "POST", `/api/meetings/${id}/answer`, decline);
    expect(own.statusCode).toBe(403);
    const cancel = await f.call(client, "POST", `${url}/cancel`, { reason: "", version: 1 });
    expect(cancel.statusCode).toBe(403);
    const stale = await f.call(client, "POST", `${url}/answer`, { ...decline, version: 2 });
    expect(stale.statusCode).toBe(409);
    expect(stale.json()).toStrictEqual(apiErrorSchema.parse(stale.json()));
    expect(stale.json().error.code).toBe("conflict");
    await testApp.mailSettled();
    expect(testApp.mail.sent).toHaveLength(before);
    expect((await f.call(client, "GET", url)).json()).toMatchObject({
      status: "pending",
      version: 1,
      host: original.host,
    });

    const answered = await f.call(client, "POST", `${url}/answer`, decline);
    expect(answered.statusCode).toBe(200);
    expect(answered.json()).toStrictEqual(meetingSchema.parse(answered.json()));
    expect(answered.json()).toMatchObject({
      status: "declined",
      attendeeMessage: decline.message,
      version: 2,
      host: original.host,
      actions: [],
    });
    await testApp.mailSettled();
    expect(testApp.mail.lastTo("account-manager@acme.test")?.text).toContain(decline.message);
  });

  it("lets an owner cancel a confirmed booking but prevents withdrawal", async () => {
    const { testApp, f, manager, booking } = fixture();
    const client = await signInAs(testApp.app, "client");
    const created = await f.call(manager, "POST", "/api/meetings", booking());
    expect(created.statusCode).toBe(201);
    const url = `/api/my-meetings/${created.json().id}`;
    const body = { reason: "Plans changed", version: 1 };
    expect((await f.call(client, "POST", `${url}/withdraw`, body)).statusCode).toBe(403);
    const cancelled = await f.call(client, "POST", `${url}/cancel`, body);
    expect(cancelled.statusCode).toBe(200);
    expect(cancelled.json()).toMatchObject({
      status: "cancelled",
      version: 2,
      cancelReason: body.reason,
    });
    await testApp.mailSettled();
    const mail = testApp.mail.lastTo("account-manager@acme.test");
    expect(mail?.attachments?.[0]?.content).toContain("METHOD:CANCEL");
  });

  it("confirms a client's request, makes the answerer its host and tells the client", async () => {
    const { testApp, f, manager, upcoming } = fixture();
    const request = (await upcoming(manager)).find((m) => m.topic === "Website copy review")!;
    const res = await f.call(manager, "POST", `/api/meetings/${request.id}/answer`, {
      answer: "confirm",
      message: "See you then",
      version: request.version,
    });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ status: "confirmed", host: { name: expect.any(String) } });
    const stale = await f.call(manager, "POST", `/api/meetings/${request.id}/answer`, {
      answer: "decline",
      message: "",
      version: request.version,
    });
    expect(stale.statusCode).toBe(403);
    await testApp.mailSettled();
    expect(testApp.mail.lastTo("client@acme.test")?.text).toContain("See you then");
  });

  it("won't let the sender answer their own proposal", async () => {
    const { f, manager, upcoming } = fixture();
    const proposal = (await upcoming(manager)).find((m) => m.topic === "Ad budget sign-off")!;
    const res = await f.call(manager, "POST", `/api/meetings/${proposal.id}/answer`, {
      answer: "confirm",
      message: "",
      version: proposal.version,
    });
    expect(res.statusCode).toBe(403);
  });

  it("turns away an edit made against an older version", async () => {
    const { f, manager, booking } = fixture();
    const id = (
      await f.call(manager, "POST", "/api/meetings", booking({ topic: "Movable" }))
    ).json().id;
    const edit = (version: number) =>
      f.call(manager, "PUT", `/api/meetings/${id}`, { ...booking({ topic: "Moved" }), version });
    expect((await edit(1)).statusCode).toBe(200);
    expect((await edit(1)).statusCode).toBe(409);
  });

  it("cancels a confirmed meeting and sends the calendar a cancellation", async () => {
    const { testApp, f, manager, booking } = fixture();
    const id = (
      await f.call(manager, "POST", "/api/meetings", booking({ topic: "Called off" }))
    ).json().id;
    const res = await f.call(manager, "POST", `/api/meetings/${id}/cancel`, {
      reason: "Ill",
      version: 1,
    });
    expect(res.json()).toMatchObject({
      status: "cancelled",
      viewerState: "cancelled",
      actions: [],
    });
    await testApp.mailSettled();
    const mail = testApp.mail.lastTo("client@acme.test");
    expect(mail?.subject).toBe("Meeting cancelled: Called off");
    expect(mail?.attachments?.[0]?.content).toContain("METHOD:CANCEL");
  });

  it("gives the same 404 for a malformed id or one the viewer can't see", async () => {
    const { f, manager, director, upcoming } = fixture();
    const hidden = (await upcoming(director)).find((m) => m.topic === "New season offers")!;
    for (const id of ["nope", hidden.id]) {
      const res = await f.call(manager, "GET", `/api/meetings/${id}`);
      expect(res.statusCode).toBe(404);
    }
  });
});
