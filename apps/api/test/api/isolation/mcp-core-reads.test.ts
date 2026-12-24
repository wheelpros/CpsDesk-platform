import { randomUUID } from "node:crypto";
import { Logger } from "@nestjs/common";
import { beforeAll, beforeEach, expect, it, vi } from "vitest";
import { z } from "zod";
import {
  CORE_SCOPES,
  contentWarning,
  coreReadAreas,
  type AccessScope,
  type ReadName,
} from "@cpsdesk/contracts";
import { withoutAuditInsert } from "../support/mcp/audit-failure.repository";
import { mcpFixture, type Pair } from "../support/mcp/fixture";
import { authorize } from "../support/mcp/oauth/authorization";
import { allowApps, everyApp } from "../support/mcp/policy";
import { exchange, invoke } from "../support/mcp/requests";
import { agencyIdOf, caller, signInAs } from "../support/people";
import { OAuthRedis, oauthKey } from "../../../src/modules/oauth/provider/oauth-redis";
import { AnnouncementsService } from "../../../src/modules/announcements/announcements.service";
import { coreRecords, inputsFor, notice } from "../support/mcp/core-records";
import { signIn } from "../support/test-app";

const fixture = mcpFixture(false, true);
const readNames = Object.keys(coreReadAreas) as (keyof typeof coreReadAreas)[];
const areas = [...CORE_SCOPES];
const range = { from: "2027-01-01", to: "2027-01-07" };

async function connect(access: AccessScope[] = areas, cookie = fixture().cookie) {
  const { first, second } = fixture();
  const { error, ...proof } = await authorize(first.fetch, cookie, "allow", {
    scope: ["whoami", ...areas].join(" "),
    access,
  });
  expect(error).toBeNull();
  const reply = await exchange(second.fetch, { ...proof, grant_type: "authorization_code" });
  expect(reply.status).toBe(200);
  return ((await reply.json()) as Pair).access_token;
}

let own: Awaited<ReturnType<typeof coreRecords>>;
let foreign: typeof own;
beforeAll(async () => {
  const { cookie, portal } = fixture();
  await allowApps(portal, everyApp, "demo", areas);
  own = await coreRecords(portal, "demo", cookie);
  foreign = await coreRecords(portal, "beta", await signIn(portal.app, "beta"));
});

// The whole file runs as one person, whose calls a minute are limited.
beforeEach(async () => {
  const { portal, user } = fixture();
  const agencyId = await agencyIdOf(portal.app, "demo");
  await portal.app.get(OAuthRedis).client.del(oauthKey(agencyId, "staff-budget", user.id));
});

async function list(token: string) {
  const reply = await invoke(fixture().second.fetch, token, { method: "tools/list" });
  expect(reply.status).toBe(200);
  const { result } = z
    .object({
      result: z.object({
        tools: z.array(
          z.object({
            name: z.string(),
            inputSchema: z.object({ type: z.literal("object") }),
            outputSchema: z.object({ type: z.literal("object") }),
            annotations: z.object({
              readOnlyHint: z.literal(true),
              openWorldHint: z.literal(false),
            }),
          }),
        ),
      }),
    })
    .parse(await reply.json());
  return result.tools.map((t) => t.name).sort();
}

async function call(token: string, name: ReadName, args: object = {}) {
  const reply = await invoke(fixture().first.fetch, token, { name, args });
  expect(reply.status).toBe(200);
  expect(reply.headers.get("cache-control")).toBe("no-store");
  return reply.json();
}

async function read(token: string, name: ReadName, args?: object) {
  const rpc = await call(token, name, args);
  expect(rpc, name).toMatchObject({ result: { structuredContent: { warning: contentWarning } } });
  const { result } = z
    .object({
      result: z.object({
        content: z.tuple([z.object({ text: z.string() })]),
        structuredContent: z.object({
          warning: z.literal(contentWarning),
          untrusted_content: z.record(z.string(), z.unknown()),
        }),
      }),
    })
    .parse(rpc);
  expect(JSON.parse(result.content[0].text)).toStrictEqual(result.structuredContent);
  expect(result.content[0].text).not.toMatch(
    /imageUrl|workNote|guestEmail|email|password|tokenHash|fileUrl|Do not expose/,
  );
  return result.structuredContent.untrusted_content;
}

it("offers and executes all 17 approved reads across replicas without exposing internal fields", async () => {
  const token = await connect();
  expect(await list(token)).toEqual(["whoami", ...readNames].sort());
  expect(await read(token, "get_dashboard")).toMatchObject({
    assignedPhases: 1,
    meetingsToday: expect.any(Number),
    unreadNotifications: expect.any(Number),
  });
  expect(await read(token, "list_my_phases")).toMatchObject({
    items: [{ phaseId: own.phase, myStatus: "todo", estimateMinutes: null }],
  });
  expect(await read(token, "search_clients")).toMatchObject({
    items: expect.arrayContaining([expect.objectContaining({ id: own.client })]),
  });
  expect(await read(token, "get_client_overview", { id: own.client })).toEqual({
    name: expect.any(String),
  });
  expect(await read(token, "get_client_team", { id: own.client })).toMatchObject({ pageSize: 10 });
  expect(await read(token, "list_projects", { clientId: own.client })).toMatchObject({
    items: [{ id: own.project }],
  });
  expect(await read(token, "get_project", { id: own.project })).toMatchObject({
    milestones: { items: [{ id: own.phase }] },
  });
  expect(await read(token, "list_phase_teammates", { id: own.phase })).toMatchObject({
    items: [{ id: own.user, status: "todo" }],
  });
  expect(await read(token, "list_meetings")).toMatchObject({
    items: expect.arrayContaining([expect.objectContaining({ id: own.meeting })]),
  });
  const { portal, cookie } = fixture();
  expect(await read(token, "get_meeting", { id: own.meeting })).toMatchObject({
    id: own.meeting,
    calledOff: null,
  });
  const staff = caller(portal.app, "demo");
  const { version } = (await staff(cookie, "GET", `/api/meetings/${own.meeting}`)).json();
  const decline = { answer: "decline", message: "Office closed", version };
  await staff(cookie, "POST", `/api/meetings/${own.meeting}/answer`, decline);
  expect(await read(token, "get_meeting", { id: own.meeting })).toMatchObject({
    status: "declined",
    calledOff: { by: expect.any(String), at: expect.any(String), reason: decline.message },
  });
  const upcoming = await caller(portal.app, "demo")(cookie, "GET", "/api/meetings/upcoming");
  expect(await read(token, "list_pending_approvals")).toMatchObject({
    total: upcoming.json().counts.needsAnswer,
    pageSize: 10,
  });
  expect(await read(token, "list_booking_requests")).toMatchObject({
    items: [{ id: own.request, topic: "Schedule review", attendeeName: "Guest" }],
    pageSize: 10,
  });
  expect(await read(token, "list_my_notifications")).toMatchObject({ pageSize: 10 });
  expect(await read(token, "get_open_times", range)).toMatchObject({
    timeZone: expect.any(String),
  });
  expect(await read(token, "list_client_people", { id: own.client })).toMatchObject({
    items: expect.arrayContaining([
      { id: expect.any(String), name: expect.any(String), jobTitle: null, isOwner: true },
    ]),
  });
  expect(await read(token, "get_announcement", { id: own.announcement })).toEqual({
    title: expect.any(String),
    sentBy: expect.any(String),
    eventDate: expect.toBeOneOf([expect.any(String), null]),
    body: notice,
  });
  const log = await caller(portal.app, "demo")(
    cookie,
    "GET",
    "/api/me/connected-apps/activity?module=announcements:read&operation=get_announcement",
  );
  expect(log.json()).toMatchObject({
    items: [{ operation: "get_announcement", outcome: "success" }],
  });
  expect(log.body).not.toContain(notice);
});

it("rejects caller-selected agencies on every read", async () => {
  const agencyId = await agencyIdOf(fixture().portal.app, "beta");
  const token = await connect();
  for (const tool of readNames) {
    const args = inputsFor(own, range)[tool];
    expect(await call(token, tool, { ...args, agencyId }), tool).not.toHaveProperty(
      "result.structuredContent",
    );
  }
});

it("treats foreign, missing and malformed IDs alike", async () => {
  const token = await connect();
  for (const [tool, id] of [
    ["get_client_overview", foreign.client],
    ["get_client_team", foreign.client],
    ["list_client_people", foreign.client],
    ["get_project", foreign.project],
    ["list_phase_teammates", foreign.phase],
    ["get_meeting", foreign.meeting],
    ["get_announcement", foreign.announcement],
  ] as const) {
    for (const value of [id, randomUUID(), "bad-id"]) {
      expect(await call(token, tool, { id: value })).toMatchObject({
        result: { isError: true, content: [{ text: "Not found" }] },
      });
    }
  }
  for (const [host, clientId] of [
    [foreign.user, foreign.client],
    [randomUUID(), randomUUID()],
    ["bad-id", "bad-id"],
  ] as const) {
    expect(await read(token, "get_open_times", { ...range, host })).toMatchObject({
      items: [],
      total: 0,
    });
    expect(await read(token, "list_projects", { clientId })).toMatchObject({ items: [], total: 0 });
  }
});

it.each(["admin", "super_admin", "account_manager"] as const)(
  "matches the %s portal pages and loses access when a permission is removed",
  async (role) => {
    const { portal, cookie: director } = fixture();
    const session = await signInAs(portal.app, role, "demo");
    const browser = caller(portal.app, "demo");
    const { id } = (await browser(session, "GET", "/api/auth/me")).json();
    const allowed =
      role === "admin"
        ? areas.filter((area) => area !== "clients:read" && area !== "meetings:read")
        : areas;
    const token = await connect(allowed, session);
    const names = await list(token);
    for (const [name, path] of [
      ["search_clients", "clients"],
      ["list_meetings", "meetings/upcoming"],
      ["list_projects", "projects"],
    ] as const) {
      const response = await browser(session, "GET", "/api/" + path);
      expect(names.includes(name)).toBe(response.statusCode === 200);
      if (response.statusCode === 200 && name !== "list_meetings") {
        expect(await read(token, name)).toMatchObject({ total: response.json().total });
      }
    }
    const change = async (allowed: boolean | null) => {
      const response = await browser(director, "PUT", "/api/settings/permissions/people/" + id, {
        changes: [{ permission: "pages.projects", allowed }],
      });
      expect(response.statusCode).toBe(200);
    };
    await change(false);
    try {
      expect(await list(token)).not.toContain("get_project");
      expect(await call(token, "list_projects")).not.toHaveProperty("result.structuredContent");
    } finally {
      await change(null);
    }
  },
);

it("keeps identity-only grants narrow and applies a Director reduction to the next call", async () => {
  const { portal, tokens } = fixture();
  expect(await list((await tokens()).access_token)).toEqual(["whoami"]);
  const token = await connect(["notifications:read"]);
  expect(await list(token)).toEqual(["list_my_notifications", "whoami"]);
  expect(await call(token, "get_announcement", { id: own.announcement })).not.toHaveProperty(
    "result.structuredContent",
  );
  await allowApps(portal);
  try {
    expect(await list(token)).toEqual(["whoami"]);
    expect(await call(token, "list_my_notifications")).not.toHaveProperty(
      "result.structuredContent",
    );
  } finally {
    await allowApps(portal, everyApp, "demo", areas);
  }
});

it("can follow a notification to an announcement only with separate approval", async () => {
  const cookie = await signInAs(fixture().portal.app, "account_manager", "demo");
  const limited = await connect(["notifications:read"], cookie);
  expect(JSON.stringify(await read(limited, "list_my_notifications"))).not.toContain(
    own.announcement,
  );
  const token = await connect(["notifications:read", "announcements:read"], cookie);
  const inbox = await read(token, "list_my_notifications");
  expect(inbox.items).toContainEqual(
    expect.objectContaining({ announcementId: own.announcement, unread: true }),
  );
  expect(await read(token, "get_announcement", { id: own.announcement })).toMatchObject({
    body: notice,
  });
  expect(await read(token, "list_my_notifications")).toEqual(inbox);
  // Reading what was sent is for the people who send.
  expect(await list(token)).not.toContain("list_sent_announcements");
});

it("lists sent announcements for a Director, and never another agency's", async () => {
  const { items } = await read(await connect(["announcements:read"]), "list_sent_announcements");
  expect(items).toContainEqual({
    id: own.announcement,
    audience: "team",
    title: "News",
    sentBy: expect.any(String),
    createdAt: expect.any(String),
    editedAt: null,
    recipients: expect.any(Number),
    alsoByEmail: false,
  });
  expect(JSON.stringify(items)).not.toContain(foreign.announcement);
});

it("withholds a private reply on activity failure and records the recovered legacy call", async () => {
  const { portal, first, cookie } = fixture();
  const token = await connect(["announcements:read"]);
  const name = "get_announcement";
  const args = { id: own.announcement };
  const failed = await withoutAuditInsert(portal, () => invoke(first.fetch, token, { name, args }));
  expect(failed.status).toBe(500);
  expect(await failed.text()).not.toContain(notice);
  const reply = await first.fetch("/api/mcp", {
    method: "POST",
    headers: {
      accept: "application/json, text/event-stream",
      "content-type": "application/json",
      "mcp-protocol-version": "2025-11-25",
      authorization: "Bearer " + token,
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: { name, arguments: args },
    }),
  });
  expect(reply.headers.get("content-type")).toContain("text/event-stream");
  expect(await reply.text()).toContain(notice);
  const log = await caller(portal.app, "demo")(cookie, "GET", "/api/me/connected-apps/activity");
  expect(log.json().items[0]).toMatchObject({ operation: name, outcome: "success" });
});

it("hides why a read broke and logs only the kind of error", async () => {
  const { first, portal, cookie } = fixture();
  const token = await connect(["announcements:read"]);
  const broken = vi
    .spyOn(AnnouncementsService.prototype, "message")
    .mockRejectedValue(new TypeError("select body from announcements"));
  const logged = vi.spyOn(Logger.prototype, "error");
  try {
    const args = { id: own.announcement };
    const reply = await invoke(first.fetch, token, { name: "get_announcement", args });
    expect(await reply.json()).toMatchObject({
      result: {
        isError: true,
        content: [{ text: "Unable to read this data. Try again later." }],
      },
    });
    expect(logged).toHaveBeenCalledWith({
      event: "mcp_read_failed",
      operation: "get_announcement",
      requestId: expect.any(String),
      errorType: "TypeError",
    });
    expect(JSON.stringify(logged.mock.calls)).not.toContain("select body");
  } finally {
    broken.mockRestore();
    logged.mockRestore();
  }
  const log = await caller(portal.app, "demo")(cookie, "GET", "/api/me/connected-apps/activity");
  expect(log.json().items[0]).toMatchObject({ operation: "get_announcement", outcome: "failed" });
});
