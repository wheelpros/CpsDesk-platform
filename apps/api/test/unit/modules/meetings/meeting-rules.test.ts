import { describe, expect, it } from "vitest";
import {
  actionsOf,
  viewerStateOf,
  type MeetingFacts,
} from "../../../../src/modules/meetings/rules/meeting-rules";
import type {
  ClientMeetingViewer,
  StaffMeetingViewer,
} from "../../../../src/modules/meetings/view/meeting-viewer";

const now = new Date("2026-12-01T10:00:00Z");
const tomorrow = new Date("2026-12-02T10:00:00Z");
const yesterday = new Date("2026-11-30T10:00:00Z");

const staff = (over: Partial<StaffMeetingViewer> = {}): StaffMeetingViewer => ({
  kind: "staff",
  id: "am",
  canUse: true,
  seesUnassigned: false,
  ...over,
});
const client = (over: Partial<ClientMeetingViewer> = {}): ClientMeetingViewer => ({
  kind: "client",
  id: "owner",
  clientAccountId: "acct",
  isOwner: true,
  ...over,
});
const meeting = (over: Partial<MeetingFacts> = {}): MeetingFacts => ({
  status: "pending",
  requestedBy: "client",
  requestedByUserId: "owner",
  hostUserId: null,
  attendeeUserId: null,
  startsAt: tomorrow,
  ...over,
});
const proposal = meeting({ requestedBy: "staff", requestedByUserId: "am", hostUserId: "am" });

describe("meeting rules", () => {
  it("put a client's request on the staff who may answer it", () => {
    expect(viewerStateOf(staff(), meeting(), now)).toBe("needs_answer");
    expect(actionsOf(staff(), meeting(), now)).toEqual(["confirm", "decline"]);
  });

  it("leave staff without calendar.use read-only", () => {
    const admin = staff({ canUse: false });
    expect(viewerStateOf(admin, meeting(), now)).toBe("waiting_on_them");
    expect(actionsOf(admin, meeting({ status: "confirmed", hostUserId: "am" }), now)).toEqual([]);
  });

  it("let the client who asked edit or withdraw it, and nobody else on their side", () => {
    expect(viewerStateOf(client(), meeting(), now)).toBe("waiting_on_them");
    expect(actionsOf(client(), meeting(), now)).toEqual(["edit", "withdraw"]);
    expect(actionsOf(client({ id: "teammate", isOwner: false }), meeting(), now)).toEqual([]);
  });

  it("send the team's proposal to the account's owner only", () => {
    expect(viewerStateOf(client(), proposal, now)).toBe("needs_answer");
    expect(actionsOf(client(), proposal, now)).toEqual(["confirm", "decline"]);
    const teammate = client({ id: "teammate", isOwner: false });
    expect(viewerStateOf(teammate, proposal, now)).toBe("waiting_on_them");
    expect(actionsOf(teammate, proposal, now)).toEqual([]);
  });

  it("send a proposal for one person to them alone, not the account's owner", () => {
    const chosen = client({ id: "sara", isOwner: false });
    const forSara = { ...proposal, attendeeUserId: "sara" };
    expect(actionsOf(chosen, forSara, now)).toEqual(["confirm", "decline"]);
    expect(viewerStateOf(client(), forSara, now)).toBe("waiting_on_them");
    expect(actionsOf(client(), forSara, now)).toEqual([]);
    const confirmed = { ...forSara, status: "confirmed" as const };
    expect(actionsOf(chosen, confirmed, now)).toEqual(["cancel"]);
    expect(actionsOf(client(), confirmed, now)).toEqual([]);
  });

  it("let the sender edit or cancel a proposal while it waits", () => {
    expect(viewerStateOf(staff(), proposal, now)).toBe("waiting_on_them");
    expect(actionsOf(staff(), proposal, now)).toEqual(["edit", "cancel"]);
    expect(actionsOf(staff({ id: "other" }), proposal, now)).toEqual([]);
  });

  it("let the host move a confirmed meeting and any booker cancel it", () => {
    const confirmed = { ...proposal, status: "confirmed" as const };
    expect(viewerStateOf(staff(), confirmed, now)).toBe("confirmed");
    expect(actionsOf(staff(), confirmed, now)).toEqual(["edit", "cancel"]);
    expect(actionsOf(staff({ id: "other" }), confirmed, now)).toEqual(["cancel"]);
    expect(actionsOf(client(), confirmed, now)).toEqual(["cancel"]);
  });

  it("freeze a meeting once its time has come", () => {
    expect(actionsOf(staff(), meeting({ startsAt: yesterday }), now)).toEqual([]);
    expect(viewerStateOf(staff(), meeting({ startsAt: yesterday }), now)).toBe("waiting_on_them");
    expect(actionsOf(client(), meeting({ startsAt: yesterday }), now)).toEqual([]);
  });

  it("have staff set a time on a request without one, which never expires", () => {
    const untimed = meeting({ startsAt: null });
    expect(viewerStateOf(staff(), untimed, now)).toBe("needs_answer");
    expect(actionsOf(staff(), untimed, now)).toEqual(["set_time", "decline"]);
    expect(actionsOf(staff({ canUse: false }), untimed, now)).toEqual([]);
    expect(actionsOf(client(), untimed, now)).toEqual(["edit", "withdraw"]);
  });

  it("show settled meetings as they ended", () => {
    expect(viewerStateOf(client(), meeting({ status: "declined" }), now)).toBe("declined");
    expect(actionsOf(client(), meeting({ status: "cancelled" }), now)).toEqual([]);
  });
});
