import { describe, expect, it } from "vitest";
import { hostOf as host, originOf, signIn } from "../support/test-app";
import { twoAgencies } from "../support/two-agencies";

const agencies = twoAgencies();
const { call, clientsOf } = agencies;

describe("meetings across agencies", () => {
  const betaMeeting = async () => {
    const items = (await call("GET", "/api/meetings/upcoming", host("beta"))).json().items;
    return items[0] as { id: string; version: number };
  };

  it("never reads, answers, moves or cancels another agency's meeting", async () => {
    const meeting = await betaMeeting();
    const url = `/api/meetings/${meeting.id}`;
    const version = meeting.version;
    const tries = [
      call("GET", url, host("acme")),
      call("POST", `${url}/answer`, host("acme"), { answer: "decline", message: "", version }),
      call("POST", `${url}/cancel`, host("acme"), { reason: "", version }),
      call("POST", `${url}/time`, host("acme"), {
        mode: "direct",
        topic: "Taken",
        notes: "",
        startsAt: "2027-05-03T10:00:00Z",
        durationMinutes: 30,
        timeZone: "Asia/Riyadh",
        version,
      }),
      call("PUT", url, host("acme"), {
        topic: "Taken",
        notes: "",
        startsAt: "2027-05-03T10:00:00Z",
        durationMinutes: 30,
        timeZone: "Asia/Riyadh",
        version,
      }),
    ];
    for (const res of await Promise.all(tries)) {
      expect(res.statusCode).toBe(404);
      expect(res.json()).toEqual({ error: { code: "not_found", message: "Not found" } });
    }
    expect((await call("GET", url, host("beta"))).statusCode).toBe(200);
    const acmeTopics = (await call("GET", "/api/meetings/upcoming", host("acme")))
      .json()
      .items.map((m: { id: string }) => m.id);
    expect(acmeTopics).not.toContain(meeting.id);
  });

  it("never lists another agency's cancelled meetings", async () => {
    const [client] = await clientsOf("beta");
    const { id } = (
      await call("POST", "/api/meetings", host("beta"), {
        mode: "direct",
        attendee: { kind: "client", clientAccountId: client!.id },
        topic: "Beta only",
        notes: "",
        startsAt: "2027-05-05T10:00:00Z",
        durationMinutes: 30,
        timeZone: "Asia/Riyadh",
      })
    ).json();
    await call("POST", `/api/meetings/${id}/cancel`, host("beta"), { reason: "", version: 1 });
    const idsOf = async (subdomain: string) =>
      (await call("GET", "/api/meetings/cancelled", host(subdomain)))
        .json()
        .map((m: { id: string }) => m.id);
    expect(await idsOf("beta")).toContain(id);
    expect(await idsOf("acme")).not.toContain(id);
  });

  it("won't book another agency's client", async () => {
    const [betaClient] = await clientsOf("beta");
    const res = await call("POST", "/api/meetings", host("acme"), {
      mode: "direct",
      attendee: { kind: "client", clientAccountId: betaClient!.id },
      topic: "Cross",
      notes: "",
      startsAt: "2027-05-04T10:00:00Z",
      durationMinutes: 30,
      timeZone: "Europe/London",
    });
    expect(res.statusCode).toBe(404);
  });

  it("won't book this agency's client with another agency's person", async () => {
    const [acmeClient] = await clientsOf("acme");
    const [betaClient] = await clientsOf("beta");
    const [stranger] = (
      await call("GET", `/api/clients/${betaClient!.id}/members`, host("beta"))
    ).json();
    const attendee = {
      kind: "client",
      clientAccountId: acmeClient!.id,
      memberId: stranger.id,
    };
    const shared = { attendee, topic: "Cross", notes: "", durationMinutes: 30 };
    const booking = { ...shared, mode: "direct", timeZone: "Europe/London" };
    for (const [url, body] of [
      ["/api/meetings", { ...booking, startsAt: "2027-05-04T10:00:00Z" }],
      ["/api/meetings/booking-requests", { ...shared, windowDays: 7 }],
    ] as const) {
      expect((await call("POST", url, host("acme"), body)).statusCode).toBe(404);
    }
  });
});

describe("client meetings across agencies", () => {
  it("never shows a client another agency's meeting, and keeps sessions on their host", async () => {
    const betaItems = (await call("GET", "/api/meetings/upcoming", host("beta"))).json().items;
    const acmeClient = await signIn(agencies.testApp.app, "acme", undefined, "client@acme.test");
    const asClient = (subdomain: string, url: string, payload?: Record<string, unknown>) =>
      agencies.testApp.app.inject({
        method: payload ? "POST" : "GET",
        ...(payload && { payload }),
        url,
        headers: { host: host(subdomain), origin: originOf(subdomain), cookie: acmeClient },
      });
    const { id, version } = betaItems[0];
    const url = `/api/my-meetings/${id}`;
    for (const res of await Promise.all([
      asClient("acme", url),
      asClient("acme", `${url}/answer`, { answer: "decline", message: "", version }),
      asClient("acme", `${url}/cancel`, { reason: "", version }),
      asClient("acme", `${url}/withdraw`, { reason: "", version }),
    ])) {
      expect(res.statusCode).toBe(404);
      expect(res.json()).toEqual({ error: { code: "not_found", message: "Not found" } });
    }
    expect((await asClient("beta", "/api/my-meetings/upcoming")).statusCode).toBe(401);
  });

  it("never offers another agency's staff as a host", async () => {
    const betaManager = (await call("GET", "/api/auth/me", host("beta"))).json().id;
    const range = "from=2027-05-03&to=2027-05-07&duration=30";
    const res = await call(
      "GET",
      `/api/meetings/open-times?${range}&host=${betaManager}`,
      host("acme"),
    );
    expect(res.json().slots).toEqual([]);
  });
});

describe("booking links across agencies", () => {
  it("never opens or withdraws another agency's booking request", async () => {
    await call("POST", "/api/meetings/booking-requests", host("beta"), {
      attendee: { kind: "guest", name: "ضيف", email: "guest-beta@example.com" },
      topic: "Beta call",
      notes: "",
      durationMinutes: 30,
      windowDays: 7,
    });
    await agencies.testApp.mailSettled();
    const token = /#token=([\w-]+)/.exec(
      agencies.testApp.mail.lastTo("guest-beta@example.com")!.text,
    )![1]!;
    const asVisitor = (subdomain: string) =>
      agencies.testApp.app.inject({
        method: "POST",
        url: "/api/booking/view",
        payload: { token },
        headers: { host: host(subdomain), origin: originOf(subdomain) },
      });
    expect((await asVisitor("acme")).statusCode).toBe(404);
    expect((await asVisitor("beta")).statusCode).toBe(200);
    const [request] = (await call("GET", "/api/meetings/booking-requests", host("beta"))).json();
    const cancel = `/api/meetings/booking-requests/${request.id}/cancel`;
    expect((await call("POST", cancel, host("acme"))).statusCode).toBe(404);
    expect((await call("GET", "/api/meetings/booking-requests", host("acme"))).json()).toEqual([]);
  });
});

describe("client profile appointments across agencies", () => {
  it("never lists another agency's client's meetings", async () => {
    const [betaClient] = await clientsOf("beta");
    const url = `/api/clients/${betaClient!.id}/meetings?from=2027-01-01&to=2027-01-31`;
    expect((await call("GET", url, host("acme"))).statusCode).toBe(404);
    expect((await call("GET", url, host("beta"))).statusCode).toBe(200);
  });
});
