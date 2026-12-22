import { meetingSchema } from "@cpsdesk/contracts";
import { eq, meetings, withTenant } from "@cpsdesk/db";
import { describe, expect, it } from "vitest";
import { signInAs } from "../support/people";
import { meetingFixture } from "./meeting-fixture";

const fixture = meetingFixture();

const STAFF_LIST = "/api/meetings/cancelled";
const CLIENT_LIST = "/api/my-meetings/cancelled";

async function booked(over: object = {}) {
  const { testApp, f, manager, booking } = fixture();
  const client = await signInAs(testApp.app, "client");
  const created = await f.call(manager, "POST", "/api/meetings", booking(over));
  expect(created.statusCode).toBe(201);
  return { client, id: created.json().id as string };
}

/** The newest notice about a meeting, as its reader's inbox gives it. */
async function noticeOf(cookie: string, id: string) {
  const { f } = fixture();
  const page = (await f.call(cookie, "GET", "/api/notifications")).json();
  return page.items.find((item: { target: { id: string } }) => item.target.id === id);
}

describe("meetings that were called off", () => {
  it("shows staff who cancelled and why when the client calls it off", async () => {
    const { f, manager } = fixture();
    const { client, id } = await booked({ topic: "Client away" });
    const cancel = { reason: "Our office is closed", version: 1 };
    expect((await f.call(client, "POST", `/api/my-meetings/${id}/cancel`, cancel)).statusCode).toBe(
      200,
    );

    const read = (await f.call(manager, "GET", `/api/meetings/${id}`)).json();
    expect(read).toStrictEqual(meetingSchema.parse(read));
    expect(read).toMatchObject({
      status: "cancelled",
      cancelReason: cancel.reason,
      cancelledBy: { name: expect.any(String) },
      cancelledAt: expect.any(String),
    });
    const listed = (await f.call(manager, "GET", STAFF_LIST)).json();
    expect(listed[0]).toMatchObject({ id, cancelReason: cancel.reason });
    expect(await noticeOf(manager, id)).toMatchObject({
      type: "meetings.cancelled",
      params: { note: cancel.reason },
    });
  });

  it("shows the client who cancelled and why when staff call it off", async () => {
    const { f, manager } = fixture();
    const { client, id } = await booked({ topic: "Host away" });
    const cancel = { reason: "I am ill", version: 1 };
    await f.call(manager, "POST", `/api/meetings/${id}/cancel`, cancel);

    const listed = (await f.call(client, "GET", CLIENT_LIST)).json();
    expect(listed[0]).toMatchObject({
      id,
      cancelReason: cancel.reason,
      cancelledBy: { name: expect.any(String) },
    });
    expect((await noticeOf(client, id)).params.note).toBe(cancel.reason);
  });

  it("lists declined meetings too, and leaves the note out when nobody wrote one", async () => {
    const { f, manager } = fixture();
    const { client, id } = await booked({ topic: "Not this week", mode: "proposal" });
    const answer = { answer: "decline", message: "", version: 1 };
    await f.call(client, "POST", `/api/my-meetings/${id}/answer`, answer);

    const listed = (await f.call(manager, "GET", STAFF_LIST)).json();
    expect(listed[0]).toMatchObject({ id, status: "declined", cancelledBy: null });
    expect((await noticeOf(manager, id)).params).not.toHaveProperty("note");
  });

  it("drops a meeting from the list 30 days after it was called off", async () => {
    const { f, manager } = fixture();
    const { id } = await booked({ topic: "Long gone" });
    await f.call(manager, "POST", `/api/meetings/${id}/cancel`, { reason: "", version: 1 });
    const ids = async () =>
      (await f.call(manager, "GET", STAFF_LIST)).json().map((m: { id: string }) => m.id);
    expect(await ids()).toContain(id);

    const old = new Date(Date.now() - 31 * 86_400_000);
    await withTenant(f.owner.db, f.acmeId, (tx) =>
      tx.update(meetings).set({ cancelledAt: old }).where(eq(meetings.id, id)),
    );
    expect(await ids()).not.toContain(id);
  });

  it("keeps a withdrawn request readable for the staff who were told about it", async () => {
    const { testApp, f, manager, upcoming } = fixture();
    const client = await signInAs(testApp.app, "client");
    const request = (await upcoming(manager)).find((m) => m.topic === "Website copy review")!;
    const body = { reason: "Sorted by email", version: request.version };
    const withdrawn = await f.call(client, "POST", `/api/my-meetings/${request.id}/withdraw`, body);
    expect(withdrawn.statusCode).toBe(200);
    const read = await f.call(manager, "GET", `/api/meetings/${request.id}`);
    expect(read.json()).toMatchObject({ status: "cancelled", cancelReason: body.reason });
  });
});
