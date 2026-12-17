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
    expect(noticeLink(notice({}), "client")).toMatchObject({
      to: "/forms/$id/answer",
      params: { id },
    });
    expect(noticeLink(notice({}), "staff")).toMatchObject({ to: "/forms", search: { open: id } });
  });

  it("opens the assigned team form from a staff notice", () => {
    const form = notice({ type: "forms.team", target: { type: "team_form", id } });
    expect(noticeLink(form, "staff")).toMatchObject({
      to: "/forms",
      search: { team: true, open: id },
    });
  });

  it("opens a lead on its inquiry, and a phase in its project", () => {
    const lead = notice({ target: { type: "lead", id }, params: { inquiryId: other } });
    expect(noticeLink(lead, "staff")).toMatchObject({
      to: "/inquiries/$id",
      params: { id: other },
      search: { lead: id },
    });
    const phase = notice({ target: { type: "phase", id }, params: { projectId: other } });
    expect(noticeLink(phase, "client")).toMatchObject({ params: { id: other, phaseId: id } });
  });

  it("leads nowhere once its target is gone", () => {
    expect(noticeLink(notice({ gone: true }), "staff")).toBeNull();
  });
});
