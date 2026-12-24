import { describe, expect, it } from "vitest";
import { planTiming } from "../../../../src/modules/meetings/rules/meeting-timing";

const now = new Date("2026-12-01T10:00:00Z");
const staff = { kind: "staff", id: "staff", canUse: true, seesUnassigned: true } as const;
const request = {
  id: "request",
  status: "pending",
  requestedBy: "client",
  requestedByUserId: "asker",
  hostUserId: null,
  attendeeUserId: null,
  startsAt: null,
} as const;
const timing = {
  mode: "proposal",
  topic: "Spring",
  notes: null,
  startsAt: new Date("2026-12-02T10:00:00Z"),
  durationMinutes: 30,
  timeZone: "Europe/London",
  attendeeUserId: "asker",
  force: false,
} as const;

describe("giving a client's request a time", () => {
  it("turns it into the staff member's proposal, which holds their time", () => {
    const plan = planTiming(staff, request, timing, now);
    expect(plan).toMatchObject({ event: "proposed", write: { action: "meeting.proposed" } });
    expect(plan?.write.change).toMatchObject({ requestedBy: "staff", hostUserId: "staff" });
    expect(plan?.write.change).not.toHaveProperty("status");
    expect(plan?.write.needs).toEqual({
      hostUserId: "staff",
      startsAt: timing.startsAt,
      durationMinutes: 30,
      exceptId: "request",
    });
  });

  it("settles it when booked, over other meetings if forced", () => {
    const plan = planTiming(staff, request, { ...timing, mode: "direct", force: true }, now);
    expect(plan).toMatchObject({
      event: "booked",
      write: {
        action: "meeting.scheduled",
        change: { status: "confirmed", answeredByUserId: "staff", answeredAt: now },
        needs: null,
      },
    });
    expect(plan?.write.change).not.toHaveProperty("requestedBy");
  });

  it("is refused once it has a time, is settled, or for staff who can't book", () => {
    const timed = { ...request, startsAt: timing.startsAt };
    expect(planTiming(staff, timed, timing, now)).toBeNull();
    expect(planTiming(staff, { ...request, status: "declined" }, timing, now)).toBeNull();
    expect(planTiming({ ...staff, canUse: false }, request, timing, now)).toBeNull();
  });
});
