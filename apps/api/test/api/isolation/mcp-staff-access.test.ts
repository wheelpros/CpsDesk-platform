import { randomUUID } from "node:crypto";
import { expect, it, beforeAll } from "vitest";
import { z } from "zod";
import { type AccessScope, type ReadName } from "@cpsdesk/contracts";
import { mcpFixture } from "../support/mcp/fixture";
import { staffConnection } from "../support/mcp/staff-reads";
import { staffRecords, type Records } from "../support/mcp/staff-records";
import { caller, signInAs } from "../support/people";

const fixture = mcpFixture(false, true, true);
let foreign: Records;
beforeAll(async () => {
  foreign = await staffRecords(fixture().portal, "beta");
});

it("keeps malformed, missing and other agencies' IDs indistinguishable", async () => {
  const lookups: [ReadName, string][] = [
    ["get_my_client_note", foreign.clientId],
    ["get_content", foreign.post],
    ["list_content_teammates", foreign.post],
    ["get_form", foreign.form],
    ["get_form_response", foreign.form],
    ["get_inquiry_form", foreign.inquiry],
    ["get_inquiry_lead", foreign.lead],
    ["get_activity_report", foreign.report],
    ["read_chat", foreign.chat],
    ["read_client_chat", foreign.clientChat],
    ["get_permissions", foreign.reviewer],
  ];
  for (const group of [lookups.slice(0, 6), lookups.slice(6)]) {
    const send = await staffConnection(fixture);
    for (const [name, foreignId] of group) {
      for (const id of [foreignId, "bad-id", randomUUID()]) {
        const args =
          name === "read_client_chat"
            ? { id, memberId: foreign.memberId }
            : name === "get_permissions"
              ? { personId: id }
              : { id };
        const reply = await send({ name, args });
        expect(await reply.json(), name).toMatchObject({
          result: { isError: true, content: [{ text: "Not found" }] },
        });
      }
    }
  }
});

it("returns empty pages for foreign and malformed filters without resetting them", async () => {
  const send = await staffConnection(fixture);
  for (const name of [
    "list_content",
    "list_forms",
    "list_form_responses",
    "list_forms_awaiting_review",
    "list_inquiry_leads",
  ]) {
    const leads = name === "list_inquiry_leads";
    for (const id of [leads ? foreign.inquiry : foreign.clientId, "bad-id", randomUUID()]) {
      const reply = await send({ name, args: leads ? { inquiryId: id } : { clientId: id } });
      expect(await reply.json(), name).toMatchObject({
        result: { structuredContent: { untrusted_content: { items: [], total: 0 } } },
      });
    }
  }
});

it("does not count phases for a foreign, missing or malformed client", async () => {
  const send = await staffConnection(fixture);
  for (const clientId of [foreign.clientId, randomUUID(), "bad-id"]) {
    const response = await send({
      name: "get_weekly_summary",
      args: { from: new Date().toISOString().slice(0, 10), clientId },
    });
    expect(await response.json()).toMatchObject({
      result: { structuredContent: { untrusted_content: { completedPhases: 0 } } },
    });
  }
});

it.each(["admin", "super_admin", "account_manager"] as const)(
  "limits %s to their own portal access and freezes new review rights",
  async (role) => {
    const { portal, cookie } = fixture();
    const session = await signInAs(portal.app, role, "demo");
    const areas: AccessScope[] = ["messages:read", "reports:read", "forms:read", "content:read"];
    if (role === "account_manager") areas.push("inquiries:read", "client_notes:read");
    const send = await staffConnection(fixture, areas, session);
    const list = async () => {
      const res = await send({ method: "tools/list" });
      return z
        .object({ result: z.object({ tools: z.array(z.object({ name: z.string() })) }) })
        .parse(await res.json())
        .result.tools.map((t) => t.name);
    };
    const names = await list();
    expect(names.includes("list_forms_awaiting_review")).toBe(role === "account_manager");
    expect(names.includes("list_team_activity_reports")).toBe(role !== "admin");
    expect(names.includes("list_inquiries")).toBe(role === "account_manager");
    expect(names).not.toContain("get_settings");
    const call = caller(portal.app, "demo");
    for (const [name, path] of [
      ["list_content", "content"],
      ["list_forms", "forms"],
      ["list_my_activity_reports", "activity-reports/mine"],
    ] as const) {
      const portalPage = await call(session, "GET", "/api/" + path);
      expect(portalPage.statusCode).toBe(200);
      expect(await (await send({ name })).json()).toMatchObject({
        result: { structuredContent: { untrusted_content: { total: portalPage.json().total } } },
      });
    }
    const id = (await call(session, "GET", "/api/auth/me")).json().id;
    const update = async (allowed: boolean | null) => {
      const response = await call(cookie, "PUT", "/api/settings/permissions/people/" + id, {
        changes: [{ permission: "forms.review", allowed }],
      });
      expect(response.statusCode).toBe(200);
    };
    await update(role !== "account_manager");
    try {
      expect(await list()).not.toContain("list_forms_awaiting_review");
      expect(await (await send({ name: "list_forms_awaiting_review" })).json()).not.toHaveProperty(
        "result.structuredContent",
      );
    } finally {
      await update(null);
    }
  },
);

it("binds client tool results to a single member", async () => {
  const own = await staffRecords(fixture().portal, "demo");
  const send = await staffConnection(fixture);
  const memberId = randomUUID();
  const wrong = await send({ name: "read_client_chat", args: { id: own.clientChat, memberId } });
  expect(await wrong.json()).toMatchObject({ result: { isError: true } });
  const none = await send({ name: "list_client_chats", args: { memberId } });
  expect(await none.json()).toMatchObject({
    result: { structuredContent: { untrusted_content: { items: [] } } },
  });
  const right = await send({
    name: "read_client_chat",
    args: { id: own.clientChat, memberId: own.memberId },
  });
  expect(await right.json()).toMatchObject({
    result: {
      structuredContent: {
        untrusted_content: { counterpart: { userId: own.memberId, company: { id: own.clientId } } },
      },
    },
  });
});
