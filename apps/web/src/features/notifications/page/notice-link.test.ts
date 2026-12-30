import type { NotificationItem } from "@cpsdesk/contracts";
import { describe, expect, it } from "vitest";
import { noticeLink } from "./notice-link";

const id = "00000000-0000-4000-8000-000000000001";
const other = "00000000-0000-4000-8000-000000000002";

const notice = (overrides: Partial<NotificationItem>): NotificationItem => ({
  id: other,
  type: "forms.released",
  category: "forms",
  target: { type: "form", id },
  params: {},
  count: 1,
  read: false,
  gone: false,
  createdAt: "2026-12-09T10:00:00.000Z",
  ...overrides,
});

describe("where a notice leads", () => {
  it("sends a client to answer a form, and staff to the form on the list", () => {
    expect(noticeLink(notice({}), "client", true)).toMatchObject({
      to: "/forms/$id/answer",
      params: { id },
    });
    expect(noticeLink(notice({}), "staff", true)).toMatchObject({
      to: "/forms",
      search: { open: id },
    });
  });

  it("opens the assigned team form from a staff notice", () => {
    const form = notice({ type: "forms.team", target: { type: "team_form", id } });
    expect(noticeLink(form, "staff", true)).toMatchObject({
      to: "/forms",
      search: { team: true, open: id },
    });
  });

  it("opens a contract on its own page, for both sides", () => {
    const contract = notice({ type: "contracts.to_sign", target: { type: "contract", id } });
    for (const reader of ["client", "staff"] as const) {
      expect(noticeLink(contract, reader, true)).toMatchObject({
        to: "/documents/contracts/$id",
        params: { id },
      });
    }
  });

  it("opens a lead on its inquiry, and a phase in its project", () => {
    const lead = notice({ target: { type: "lead", id }, params: { inquiryId: other } });
    expect(noticeLink(lead, "staff", true)).toMatchObject({
      to: "/inquiries/$id",
      params: { id: other },
      search: { lead: id },
    });
    const phase = notice({ target: { type: "phase", id }, params: { projectId: other } });
    expect(noticeLink(phase, "client", true)).toMatchObject({
      params: { id: other, phaseId: id },
    });
  });

  it("opens the exact meeting, on the dashboard for a client and on Appointments for staff", () => {
    const cancelled = notice({ type: "meetings.cancelled", target: { type: "meeting", id } });
    expect(noticeLink(cancelled, "client", true)).toMatchObject({
      to: "/",
      search: { meeting: id },
    });
    expect(noticeLink(cancelled, "staff", true)).toMatchObject({
      to: "/appointments",
      search: { meeting: id },
    });
  });

  it("opens a client only for someone allowed into client profiles", () => {
    const client = notice({ target: { type: "client", id } });
    expect(noticeLink(client, "staff", true)).toMatchObject({ to: "/clients/$id" });
    expect(noticeLink(client, "staff", false)).toBeNull();
  });

  it("leads nowhere once its target is gone", () => {
    expect(noticeLink(notice({ gone: true }), "staff", true)).toBeNull();
  });
});
