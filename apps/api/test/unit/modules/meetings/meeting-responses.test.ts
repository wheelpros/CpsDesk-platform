import { describe, expect, it } from "vitest";
import { planAnswer } from "../../../../src/modules/meetings/rules/meeting-responses";

const now = new Date("2026-12-01T10:00:00Z");
const staff = { kind: "staff", id: "staff", canUse: true, seesUnassigned: true } as const;
const owner = { kind: "client", id: "owner", clientAccountId: "client", isOwner: true } as const;
const request = {
  id: "request",
  status: "pending",
  requestedBy: "client",
  requestedByUserId: owner.id,
  hostUserId: null,
  startsAt: new Date("2026-12-02T10:00:00Z"),
  durationMinutes: 30,
} as const;
const proposal = {
  ...request,
  requestedBy: "staff",
  requestedByUserId: staff.id,
  hostUserId: staff.id,
} as const;
const confirm = { answer: "confirm", message: "See you there", force: false } as const;

describe("planning a meeting answer", () => {
  it("assigns an unclaimed request to the answerer and checks that host's time", () => {
    expect(planAnswer(staff, request, confirm, now)).toEqual({
      event: "confirmed",
      write: {
        action: "meeting.confirmed",
        change: {
          status: "confirmed",
          hostUserId: staff.id,
          answeredByUserId: staff.id,
          answeredAt: now,
          attendeeMessage: confirm.message,
        },
        needs: {
          hostUserId: staff.id,
          startsAt: request.startsAt,
          durationMinutes: 30,
          exceptId: request.id,
        },
      },
    });
  });

  it("checks the assigned host unless staff explicitly force confirmation", () => {
    const assigned = { ...request, hostUserId: "assigned" };
    const plan = planAnswer(staff, assigned, confirm, now);
    expect(plan?.write.change.hostUserId).toBe("assigned");
    expect(plan?.write.needs?.hostUserId).toBe("assigned");
    const forced = planAnswer(staff, assigned, { ...confirm, force: true }, now);
    expect(forced?.write.needs).toBeNull();
    expect(forced?.write.change.hostUserId).toBe("assigned");
  });

  it("leaves an unassigned request without a host on decline", () => {
    expect(planAnswer(staff, request, { ...confirm, answer: "decline" }, now)).toMatchObject({
      event: "declined",
      write: {
        action: "meeting.declined",
        change: { status: "declined", hostUserId: null },
        needs: null,
      },
    });
  });

  it("leaves the host and booked time untouched on a client answer", () => {
    const plan = planAnswer(owner, proposal, confirm, now);
    expect(plan?.write.change.answeredByUserId).toBe(owner.id);
    expect(plan?.write.change).not.toHaveProperty("hostUserId");
    expect(plan?.write).not.toHaveProperty("needs");
  });

  it("denies the wrong side and closes answers at the start time even with force", () => {
    expect(planAnswer(owner, request, confirm, now)).toBeNull();
    expect(planAnswer(staff, request, { ...confirm, force: true }, request.startsAt)).toBeNull();
  });
});
