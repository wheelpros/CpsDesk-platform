import { meetings, withTenant } from "@cpsdesk/db";
import { describe, expect, it } from "vitest";
import { signInAs } from "../support/people";
import { meetingFixture } from "./meeting-fixture";

const fixture = meetingFixture();

/** A request as clients once sent them, with one of the team's open times. */
async function timedRequest(cookie: string, startsAt: string, topic = "Asked with a time") {
  const { f } = fixture();
  const { id: requestedByUserId } = (await f.call(cookie, "GET", "/api/auth/me")).json();
  const [row] = await withTenant(f.owner.db, f.acmeId, (tx) =>
    tx
      .insert(meetings)
      .values({
        agencyId: f.acmeId,
        clientAccountId: f.northwind,
        requestedBy: "client",
        source: "request",
        requestedByUserId,
        topic,
        startsAt: new Date(startsAt),
        durationMinutes: 45,
        timeZone: "Europe/London",
      })
      .returning({ id: meetings.id }),
  );
  return row!.id;
}
const client = () => signInAs(fixture().testApp.app, "client");

describe("requests sent with a time before clients stopped choosing one", () => {
  it("keep their time when the client rewords them", async () => {
    const { f, manager, nextSlot } = fixture();
    const cookie = await client();
    const startsAt = nextSlot();
    const id = await timedRequest(cookie, startsAt);
    const edit = { topic: "Reworded", notes: "", version: 1 };
    const edited = await f.call(cookie, "PUT", `/api/my-meetings/${id}`, edit);
    expect(edited.json()).toMatchObject({
      topic: "Reworded",
      startsAt: new Date(startsAt).toISOString(),
      durationMinutes: 45,
    });
    const seen = (await f.call(manager, "GET", `/api/meetings/${id}`)).json();
    expect(seen.actions).toEqual(["confirm", "decline"]);
  });

  it("can't be given another time, only confirmed or declined", async () => {
    const { f, manager, nextSlot, booking } = fixture();
    const id = await timedRequest(await client(), nextSlot());
    const res = await f.call(manager, "POST", `/api/meetings/${id}/time`, {
      ...booking(),
      version: 1,
    });
    expect(res.statusCode).toBe(403);
  });

  it("make staff say so before confirming one over another of their meetings", async () => {
    const { f, manager, nextSlot } = fixture();
    const [cookie, startsAt] = [await client(), nextSlot()];
    const ids = [
      await timedRequest(cookie, startsAt, "Same time A"),
      await timedRequest(cookie, startsAt, "Same time B"),
    ];
    const confirm = (id: string, force = false) =>
      f.call(manager, "POST", `/api/meetings/${id}/answer`, {
        answer: "confirm",
        message: "",
        version: 1,
        force,
      });
    const answers = await Promise.all(ids.map((id) => confirm(id)));
    expect(answers.map((res) => res.statusCode).sort()).toEqual([200, 409]);
    const refused = answers.findIndex((res) => res.statusCode === 409);
    expect(answers[refused]!.json().error.code).toBe("meeting_clash");
    const forced = await confirm(ids[refused]!, true);
    expect(forced.json()).toMatchObject({ status: "confirmed" });
  });
});
