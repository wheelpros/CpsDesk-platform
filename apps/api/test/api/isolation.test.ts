/*
 * Agency isolation through the real HTTP stack on a real PostgreSQL. Every
 * new agency-owned endpoint gets a case here: another agency's ids must be
 * invisible, and a body can never choose the agency.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { EVERYONE, people, PRIVATE, uploader } from "./support/library-fixtures";
import { multipartFile } from "./support/multipart";
import { caller, signInAs } from "./support/people";
import { hostOf as host, originOf, signIn, startTestApp, type TestApp } from "./support/test-app";

let testApp: TestApp;
const cookies: Record<string, string> = {};

beforeAll(async () => {
  testApp = await startTestApp();
  cookies.acme = await signIn(testApp.app, "acme");
  cookies.beta = await signIn(testApp.app, "beta");
}, 120_000);

afterAll(async () => {
  await testApp?.close();
});

/** A request from a signed-in director's browser on that host. */
function call(
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
  url: string,
  hostName: string,
  payload?: object,
) {
  const subdomain = hostName.split(".")[0]!;
  const headers = { host: hostName, origin: originOf(subdomain), cookie: cookies[subdomain] ?? "" };
  return testApp.app.inject({ method, url, headers, payload });
}

async function clientsOf(
  subdomain: string,
): Promise<{ id: string; name: string; ownerEmail: string | null }[]> {
  return (await call("GET", "/api/clients", host(subdomain))).json().items;
}

describe("host to agency", () => {
  it("answers the health check on any host", async () => {
    const res = await call("GET", "/api/health", "localhost");
    expect(res.json()).toEqual({ status: "ok", database: "up" });
  });

  it("brands the shell with the host's agency", async () => {
    const res = await call("GET", "/api/agency", host("beta"));
    expect(res.json()).toMatchObject({ subdomain: "beta", defaultLocale: "ar" });
  });

  it.each(["nobody.cpsdesk.test", "cpsdesk.test", "acme.other.test", "localhost"])(
    "gives %s the same 404 as an unknown page",
    async (hostName) => {
      const res = await call("GET", "/api/clients", hostName);
      expect(res.statusCode).toBe(404);
      expect(res.json()).toEqual({ error: { code: "not_found", message: "Not found" } });
    },
  );

  it("ignores X-Forwarded-Host unless the proxy is trusted", async () => {
    const res = await testApp.app.inject({
      method: "GET",
      url: "/api/agency",
      headers: { host: host("acme"), "x-forwarded-host": host("beta") },
    });
    expect(res.json().subdomain).toBe("acme");
  });
});

describe("branding across agencies", () => {
  it("gives each host its own colour and logo", async () => {
    const acme = (await call("GET", "/api/agency", host("acme"))).json();
    const beta = (await call("GET", "/api/agency", host("beta"))).json();
    expect(acme.brand).toMatchObject({
      color: null,
      logoUrl: expect.stringMatching(/^\/api\/agency\/logo\?v=/),
    });
    expect(beta.brand).toEqual({ color: "#0f766e", logoUrl: null, logoDarkUrl: null });
  });

  it("serves a logo only to its own agency's host", async () => {
    const acme = await call("GET", "/api/agency/logo", host("acme"));
    expect(acme.statusCode).toBe(200);
    expect(acme.headers["content-type"]).toBe("image/png");
    expect(acme.rawPayload.subarray(1, 4).toString()).toBe("PNG");
    expect((await call("GET", "/api/agency/logo", host("beta"))).statusCode).toBe(404);
    expect((await call("GET", "/api/agency/logo", "nobody.cpsdesk.test")).statusCode).toBe(404);
  });
});

describe("one-time links across agencies", () => {
  it("won't spend one agency's reset link on another agency's host", async () => {
    await call("POST", "/api/auth/password-reset", host("acme"), { email: "client@acme.test" });
    await testApp.mailSettled();
    const token = /#token=([\w-]{43})/.exec(testApp.mail.lastTo("client@acme.test")!.text)![1];
    const wrongHost = { token, password: "a-brand-new-passphrase" };
    expect(
      (await call("POST", "/api/auth/password-reset/check", host("beta"), { token })).statusCode,
    ).toBe(410);
    expect(
      (await call("POST", "/api/auth/password-reset/complete", host("beta"), wrongHost)).statusCode,
    ).toBe(410);
    expect(
      (await call("POST", "/api/auth/password-reset/check", host("acme"), { token })).statusCode,
    ).toBe(204);
  });
});

describe("invitations across agencies", () => {
  it("won't open or accept one agency's invitation on another agency's host", async () => {
    await call("POST", "/api/invitations", host("beta"), { email: "new-hire@beta.test" });
    await testApp.mailSettled();
    const token = /#token=([\w-]{43})/.exec(testApp.mail.lastTo("new-hire@beta.test")!.text)![1];
    const accept = { token, name: "Intruder", password: "a-brand-new-passphrase" };
    expect((await call("POST", "/api/invitations/check", host("acme"), { token })).statusCode).toBe(
      410,
    );
    expect((await call("POST", "/api/invitations/accept", host("acme"), accept)).statusCode).toBe(
      410,
    );
    expect((await call("POST", "/api/invitations/check", host("beta"), { token })).statusCode).toBe(
      200,
    );
  });
});

describe("sign-up requests across agencies", () => {
  it("files the request under the host's agency, whatever the body says", async () => {
    const acmeId = (await call("GET", "/api/agency", host("acme"))).json().id;
    const res = await call("POST", "/api/sign-up", host("beta"), {
      name: "Huda",
      email: "huda@isolation.test",
      company: "Desert Rose",
      password: "a-long-enough-passphrase",
      locale: "ar",
      agencyId: acmeId,
    });
    expect(res.statusCode).toBe(202);
  });
});

describe("the sign-up queue across agencies", () => {
  it("lists only the host's waiting sign-ups", async () => {
    const acme = (await call("GET", "/api/clients/sign-ups", host("acme"))).json().items;
    expect(acme.map((r: { email: string }) => r.email)).not.toContain("huda@oasis-sweets.test");
  });

  it("can't open, approve or reject another agency's sign-up", async () => {
    const [betaRequest] = (await call("GET", "/api/clients/sign-ups", host("beta"))).json().items;
    const url = `/api/clients/sign-ups/${betaRequest.id}`;
    expect((await call("GET", url, host("acme"))).statusCode).toBe(404);
    expect((await call("POST", `${url}/approve`, host("acme"))).statusCode).toBe(404);
    expect((await call("POST", `${url}/reject`, host("acme"))).statusCode).toBe(404);
    expect((await call("GET", url, host("beta"))).statusCode).toBe(200);
  });
});

describe("client accounts across agencies", () => {
  it("lists only the host's agency", async () => {
    const acme = await clientsOf("acme");
    const beta = await clientsOf("beta");
    expect(acme.map((c) => c.name)).toEqual(["Blue Dune Cafe", "Northwind Trading"]);
    expect(beta.map((c) => c.name)).not.toContain("Northwind Trading");
  });

  it("never finds another agency's client by search", async () => {
    const res = await call("GET", "/api/clients?search=Falcon", host("acme"));
    expect(res.json()).toMatchObject({ items: [], total: 0 });
  });

  it("returns 404 for another agency's id", async () => {
    const [betaClient] = await clientsOf("beta");
    const res = await call("GET", `/api/clients/${betaClient!.id}`, host("acme"));
    expect(res.statusCode).toBe(404);
  });

  it("keeps staff teams inside their agency", async () => {
    const [acmeClient] = await clientsOf("acme");
    const betaClient = (await clientsOf("beta")).find((c) => c.name === "مطاعم الواحة");
    const betaTeam = (
      await call("GET", `/api/clients/${betaClient!.id}/staff`, host("beta"))
    ).json();
    const betaManager = betaTeam.columns[0].members[0].id;
    // Another agency's client, from this host.
    expect(
      (await call("GET", `/api/clients/${betaClient!.id}/staff`, host("acme"))).statusCode,
    ).toBe(404);
    const steal = `/api/clients/${betaClient!.id}/staff/${betaManager}`;
    expect((await call("DELETE", steal, host("acme"))).statusCode).toBe(404);
    // Another agency's person, onto this agency's client.
    const add = await call("POST", `/api/clients/${acmeClient!.id}/staff`, host("acme"), {
      userId: betaManager,
    });
    expect(add.statusCode).toBe(404);
  });

  it("can't reach another agency's people, owner or accounts to merge", async () => {
    const [acmeClient] = await clientsOf("acme");
    const [betaClient] = await clientsOf("beta");
    const betaProfile = (await call("GET", `/api/clients/${betaClient!.id}`, host("beta"))).json();
    const betaOwner = betaProfile.owner.id;
    const beta = `/api/clients/${betaClient!.id}`;
    const acme = `/api/clients/${acmeClient!.id}`;
    expect((await call("DELETE", `${beta}/people/${betaOwner}`, host("acme"))).statusCode).toBe(
      404,
    );
    expect((await call("DELETE", `${acme}/people/${betaOwner}`, host("acme"))).statusCode).toBe(
      404,
    );
    const owner = { personId: betaOwner, confirm: "OWNER" };
    expect((await call("POST", `${acme}/owner`, host("acme"), owner)).statusCode).toBe(404);
    expect(
      (await call("GET", `${acme}/merge-preview?from=${betaClient!.id}`, host("acme"))).statusCode,
    ).toBe(404);
    const merge = { from: betaClient!.id, confirm: "MERGE" };
    expect((await call("POST", `${acme}/merge`, host("acme"), merge)).statusCode).toBe(404);
    expect((await call("GET", beta, host("beta"))).json().owner.id).toBe(betaOwner);
  });

  it("can't edit, note or delete another agency's client", async () => {
    const [betaClient] = await clientsOf("beta");
    const url = `/api/clients/${betaClient!.id}`;
    const edit = { company: "Hijacked", phone: "", whatsapp: "", website: "", description: "" };
    expect((await call("PATCH", url, host("acme"), edit)).statusCode).toBe(404);
    expect((await call("PUT", `${url}/note`, host("acme"), { body: "x" })).statusCode).toBe(404);
    const remove = { confirm: "DELETE", ownerEmail: betaClient!.ownerEmail };
    expect((await call("DELETE", url, host("acme"), remove)).statusCode).toBe(404);
    expect((await call("GET", url, host("beta"))).json().name).toBe(betaClient!.name);
  });

  it("returns 404, not a server error, for a malformed id", async () => {
    const res = await call("GET", "/api/clients/not-a-uuid", host("acme"));
    expect(res.statusCode).toBe(404);
  });

  it("invites into the host's agency even when the body names another", async () => {
    const [betaClient] = await clientsOf("beta");
    const res = await call("POST", "/api/clients", host("acme"), {
      company: "Desert Rose",
      ownerName: "Huda",
      ownerEmail: "huda@desert-rose.test",
      agencyId: betaClient!.id,
    });
    expect(res.statusCode).toBe(201);
    expect((await clientsOf("acme")).map((c) => c.name)).toContain("Desert Rose");
    expect((await clientsOf("beta")).map((c) => c.name)).not.toContain("Desert Rose");
  });

  it("validates the body with the shared contract", async () => {
    const res = await call("POST", "/api/clients", host("acme"), {
      company: "   ",
      ownerName: "X",
      ownerEmail: "x@x.test",
    });
    expect(res.statusCode).toBe(400);
    expect(res.json().error.code).toBe("bad_request");
  });
});

describe("a client's own profile and team across agencies", () => {
  it("won't answer one agency's client on another agency's host", async () => {
    const client = await signIn(testApp.app, "acme", undefined, "client@acme.test");
    for (const [method, url] of [
      ["GET", "/api/me/profile"],
      ["GET", "/api/me/team"],
      ["POST", "/api/me/team/invites"],
      ["DELETE", "/api/me/photo"],
    ] as const) {
      const res = await testApp.app.inject({
        method,
        url,
        payload: method === "POST" ? { email: "x@beta-side.test" } : undefined,
        headers: { host: host("beta"), origin: originOf("beta"), cookie: client },
      });
      expect(res.statusCode, url).toBe(401);
    }
  });

  it("can't revoke or remove another agency's people from a team", async () => {
    const acmeOwner = await signIn(testApp.app, "acme", undefined, "client@acme.test");
    const betaProfile = (await call("GET", "/api/clients?search=Falcon", host("beta"))).json();
    const betaClient = (
      await call("GET", `/api/clients/${betaProfile.items[0].id}`, host("beta"))
    ).json();
    const betaOwner = betaClient.owner.id;
    for (const url of [`/api/me/team/invites/${betaOwner}`, `/api/me/team/${betaOwner}`]) {
      const res = await testApp.app.inject({
        method: "DELETE",
        url,
        headers: { host: host("acme"), origin: originOf("acme"), cookie: acmeOwner },
      });
      expect(res.statusCode, url).toBe(404);
    }
  });

  it("never shows a photo on another agency's host", async () => {
    const res = await call("GET", `/api/people/${crypto.randomUUID()}/photo`, host("acme"));
    expect(res.statusCode).toBe(404);
  });
});

describe("shell counts across agencies", () => {
  it("won't answer one agency's session on another agency's host", async () => {
    const res = await testApp.app.inject({
      method: "GET",
      url: "/api/shell/counts",
      headers: { host: host("beta"), origin: originOf("beta"), cookie: cookies.acme },
    });
    expect(res.statusCode).toBe(401);
  });

  it("answers on the session's own host", async () => {
    expect((await call("GET", "/api/shell/counts", host("acme"))).statusCode).toBe(200);
  });
});

describe("the time zone across agencies", () => {
  const url = "/api/settings/time-zone";

  it("changes only the host's agency, whatever the body says", async () => {
    const before = (await call("GET", url, host("beta"))).json();
    const betaId = (await call("GET", "/api/agency", host("beta"))).json().id;
    const body = { timeZone: "Asia/Tokyo", agencyId: betaId };
    expect((await call("PUT", url, host("acme"), body)).statusCode).toBe(200);
    expect((await call("GET", url, host("acme"))).json().timeZone).toBe("Asia/Tokyo");
    expect((await call("GET", url, host("beta"))).json()).toEqual(before);
  });

  it("won't answer one agency's session on another agency's host", async () => {
    for (const [method, path] of [
      ["GET", url],
      ["PUT", url],
      ["POST", `${url}/detected`],
    ] as const) {
      const res = await testApp.app.inject({
        method,
        url: path,
        payload: method === "GET" ? undefined : { timeZone: "Asia/Tokyo" },
        headers: { host: host("beta"), origin: originOf("beta"), cookie: cookies.acme },
      });
      expect(res.statusCode).toBe(401);
    }
  });
});

describe("projects across agencies", () => {
  const body = (clientId: string) => ({
    clientId,
    title: "Isolated project",
    description: null,
    startDate: "2026-01-01",
    endDate: "2026-02-01",
    status: "planning",
    progress: 0,
    managerId: null,
    memberIds: [],
  });

  async function betaProject() {
    const [betaClient] = await clientsOf("beta");
    const res = await call("POST", "/api/projects", host("beta"), body(betaClient!.id));
    return { id: res.json().id as string, clientId: betaClient!.id };
  }

  it("never lists or opens another agency's project", async () => {
    const { id } = await betaProject();
    const acme = (await call("GET", "/api/projects", host("acme"))).json();
    expect(acme.items.map((p: { id: string }) => p.id)).not.toContain(id);
    expect((await call("GET", `/api/projects/${id}`, host("acme"))).statusCode).toBe(404);
    expect((await call("GET", `/api/projects/${id}`, host("beta"))).statusCode).toBe(200);
  });

  it("can't edit or delete another agency's project", async () => {
    const { id, clientId } = await betaProject();
    const edit = { ...body(clientId), title: "Hijacked", version: 1 };
    expect((await call("PATCH", `/api/projects/${id}`, host("acme"), edit)).statusCode).toBe(404);
    const remove = { confirm: "DELETE" };
    expect((await call("DELETE", `/api/projects/${id}`, host("acme"), remove)).statusCode).toBe(
      404,
    );
    expect((await call("GET", `/api/projects/${id}`, host("beta"))).json().title).toBe(
      "Isolated project",
    );
  });

  it("can't put a project under another agency's client or person", async () => {
    const [betaClient] = await clientsOf("beta");
    const [acmeClient] = await clientsOf("acme");
    expect(
      (await call("POST", "/api/projects", host("acme"), body(betaClient!.id))).statusCode,
    ).toBe(404);
    const betaDirector = (await call("GET", "/api/auth/me", host("beta"))).json().id;
    const smuggled = { ...body(acmeClient!.id), managerId: betaDirector };
    expect((await call("POST", "/api/projects", host("acme"), smuggled)).statusCode).toBe(400);
    const member = { ...body(acmeClient!.id), memberIds: [betaDirector] };
    expect((await call("POST", "/api/projects", host("acme"), member)).statusCode).toBe(400);
  });

  it("keeps the form's pickers inside the host's agency", async () => {
    const options = (await call("GET", "/api/projects/form-options", host("acme"))).json();
    expect(options.clients.map((c: { name: string }) => c.name)).not.toContain("Falcon Logistics");
    expect(options.members.map((m: { name: string }) => m.name)).not.toContain("مدير بيتا");
  });
});

describe("phases across agencies", () => {
  const phase = {
    title: "Isolated phase",
    link: null,
    description: "",
    date: null,
    time: null,
    dueDate: null,
    priority: "low",
    notes: null,
    publishNow: true,
    teammates: [],
  };

  async function betaPhase() {
    const [betaClient] = await clientsOf("beta");
    const project = await call("POST", "/api/projects", host("beta"), {
      clientId: betaClient!.id,
      title: "Beta phases",
      description: null,
      startDate: "2026-01-01",
      endDate: "2026-02-01",
      status: "active",
      progress: 0,
      managerId: null,
      memberIds: [],
    });
    const projectId = project.json().id as string;
    const made = await call("POST", `/api/projects/${projectId}/phases`, host("beta"), phase);
    return { projectId, phaseId: made.json().id as string };
  }

  it("can't list, open, add to, edit or delete another agency's phases", async () => {
    const { projectId, phaseId } = await betaPhase();
    const list = `/api/projects/${projectId}/phases`;
    const one = `${list}/${phaseId}`;
    for (const [method, url, payload] of [
      ["GET", list, undefined],
      ["GET", `${list}/team-options`, undefined],
      ["POST", list, phase],
      ["GET", one, undefined],
      ["PATCH", one, { ...phase, version: 1 }],
      ["PUT", `${one}/my-status`, { status: "done" }],
      ["PUT", `${one}/my-note`, { workNote: "From another agency" }],
      ["DELETE", one, { confirm: "DELETE" }],
    ] as const) {
      expect((await call(method, url, host("acme"), payload)).statusCode, `${method} ${url}`).toBe(
        404,
      );
    }
    expect((await call("GET", one, host("beta"))).json().title).toBe("Isolated phase");
  });
});

describe("stored files across agencies", () => {
  it("never uploads to, removes from or serves another agency's projects", async () => {
    const [betaClient] = await clientsOf("beta");
    const project = (
      await call("POST", "/api/projects", host("beta"), {
        clientId: betaClient!.id,
        title: "Beta files",
        description: null,
        startDate: "2026-01-01",
        endDate: "2026-02-01",
        status: "active",
        progress: 0,
        managerId: null,
        memberIds: [],
      })
    ).json().id as string;
    const phase = (
      await call("POST", `/api/projects/${project}/phases`, host("beta"), {
        title: "Beta phase",
        link: null,
        description: "",
        date: null,
        time: null,
        dueDate: null,
        priority: "low",
        notes: null,
        publishNow: true,
        teammates: [],
      })
    ).json().id as string;
    const pdf = multipartFile("file", {
      name: "b.pdf",
      type: "application/pdf",
      content: Buffer.from("%PDF-1.7 beta"),
    });
    const send = (subdomain: string, url: string) =>
      testApp.app.inject({
        method: "POST",
        url,
        payload: pdf.payload,
        headers: {
          host: host(subdomain),
          origin: originOf(subdomain),
          cookie: cookies[subdomain]!,
          "content-type": pdf.contentType,
        },
      });
    const files = `/api/projects/${project}/phases/${phase}/files?kind=client`;
    const uploaded = await send("beta", files);
    const fileId = uploaded.json().clientFiles[0].id as string;

    expect((await send("acme", files)).statusCode).toBe(404);
    expect((await call("GET", `/api/files/${fileId}`, host("acme"))).statusCode).toBe(404);
    const one = `/api/projects/${project}/phases/${phase}/files/${fileId}`;
    expect((await call("DELETE", one, host("acme"))).statusCode).toBe(404);
    expect((await call("DELETE", `/api/projects/${project}/image`, host("acme"))).statusCode).toBe(
      404,
    );
    expect((await call("GET", `/api/files/${fileId}`, host("beta"))).statusCode).toBe(200);
  });
});

describe("the dashboard across agencies", () => {
  /** A beta phase the beta director is on, in a project of beta's first client. */
  async function betaWork() {
    const [betaClient] = await clientsOf("beta");
    const betaDirector = (await call("GET", "/api/auth/me", host("beta"))).json().id as string;
    const project = (
      await call("POST", "/api/projects", host("beta"), {
        clientId: betaClient!.id,
        title: "Beta dashboard",
        description: null,
        startDate: "2026-01-01",
        endDate: "2026-02-01",
        status: "active",
        progress: 0,
        managerId: null,
        memberIds: [betaDirector],
      })
    ).json().id as string;
    await call("POST", `/api/projects/${project}/phases`, host("beta"), {
      title: "Beta-only phase",
      link: null,
      description: "",
      date: "2020-01-02",
      time: null,
      dueDate: null,
      priority: "low",
      notes: null,
      publishNow: true,
      teammates: [{ userId: betaDirector, workNote: null }],
    });
    return { project };
  }

  it("lists only the host's phases in my work", async () => {
    const { project } = await betaWork();
    const titlesOn = async (subdomain: string) =>
      (await call("GET", "/api/dashboard/my-work", host(subdomain)))
        .json()
        .items.map((i: { projectId: string; title: string }) => i.projectId);
    expect(await titlesOn("beta")).toContain(project);
    expect(await titlesOn("acme")).not.toContain(project);
  });

  it("lists only the host's phases and people in the team's work", async () => {
    const { project } = await betaWork();
    const team = async (subdomain: string, query = "") =>
      (await call("GET", `/api/dashboard/team-work${query}`, host(subdomain))).json();
    const projectsOf = (work: { items: { projectId: string }[] }) =>
      work.items.map((i) => i.projectId);
    expect(projectsOf(await team("beta"))).toContain(project);
    const acme = await team("acme");
    expect(projectsOf(acme)).not.toContain(project);
    expect(acme.people.map((p: { name: string }) => p.name)).not.toContain("مدير بيتا");
    const betaDirector = (await call("GET", "/api/auth/me", host("beta"))).json().id;
    expect((await team("acme", `?person=${betaDirector}`)).items).toEqual([]);
  });

  it("shows a client only their own agency's updates on the calendar", async () => {
    await betaWork();
    const range = "/api/dashboard/calendar?from=2020-01-01&to=2020-01-31";
    const asClient = (subdomain: string, cookie: string) =>
      testApp.app.inject({
        method: "GET",
        url: range,
        headers: { host: host(subdomain), origin: originOf(subdomain), cookie },
      });
    const acmeClient = await signIn(testApp.app, "acme", undefined, "client@acme.test");
    const titles = (await asClient("acme", acmeClient))
      .json()
      .items.map((i: { title: string }) => i.title);
    expect(titles).not.toContain("Beta-only phase");
    expect((await asClient("beta", acmeClient)).statusCode).toBe(401);
  });

  it("won't answer one agency's session on another agency's host", async () => {
    const res = await testApp.app.inject({
      method: "GET",
      url: "/api/dashboard/my-work",
      headers: { host: host("beta"), origin: originOf("beta"), cookie: cookies.acme },
    });
    expect(res.statusCode).toBe(401);
  });
});

describe("client schedules across agencies", () => {
  it("never shows another agency's client", async () => {
    const [betaClient] = await clientsOf("beta");
    const url = `/api/clients/${betaClient!.id}/schedule?month=2026-01`;
    expect((await call("GET", url, host("acme"))).statusCode).toBe(404);
    expect((await call("GET", url, host("beta"))).statusCode).toBe(200);
  });
});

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
});

describe("client meetings across agencies", () => {
  it("never shows a client another agency's meeting, and keeps sessions on their host", async () => {
    const betaItems = (await call("GET", "/api/meetings/upcoming", host("beta"))).json().items;
    const acmeClient = await signIn(testApp.app, "acme", undefined, "client@acme.test");
    const asClient = (subdomain: string, url: string) =>
      testApp.app.inject({
        method: "GET",
        url,
        headers: { host: host(subdomain), origin: originOf(subdomain), cookie: acmeClient },
      });
    expect((await asClient("acme", `/api/my-meetings/${betaItems[0].id}`)).statusCode).toBe(404);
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
    await testApp.mailSettled();
    const token = /#token=([\w-]+)/.exec(testApp.mail.lastTo("guest-beta@example.com")!.text)![1]!;
    const asVisitor = (subdomain: string) =>
      testApp.app.inject({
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

describe("the Files library across agencies", () => {
  it("never opens, changes or shares another agency's file or folder", async () => {
    const beta = uploader(testApp, "beta");
    const file = await beta.upload(cookies.beta!, { name: "سري.pdf", team: EVERYONE });
    const folder = (
      await call("POST", "/api/library/folders", host("beta"), { name: "مجلد" })
    ).json();
    const [betaClient] = await clientsOf("beta");
    const url = `/api/library/files/${file.id}`;
    const audience = { team: PRIVATE, clientIds: [] };
    const tries = [
      call("GET", `${url}/preview`, host("acme")),
      call("GET", `${url}/download`, host("acme")),
      call("PATCH", url, host("acme"), { name: "taken.pdf" }),
      call("DELETE", url, host("acme"), { confirm: "DELETE" }),
      call("PUT", `${url}/audience`, host("acme"), audience),
      call("DELETE", `${url}/shares/${betaClient!.id}`, host("acme")),
      call("PATCH", `/api/library/folders/${folder.id}`, host("acme"), { name: "taken" }),
      call("DELETE", `/api/library/folders/${folder.id}`, host("acme")),
      call("GET", `/api/clients/${betaClient!.id}/files`, host("acme")),
      call("POST", "/api/library/shares", host("acme"), {
        fileIds: [file.id],
        clientIds: [betaClient!.id],
      }),
    ];
    for (const res of await Promise.all(tries)) {
      expect(res.statusCode).toBe(404);
      expect(res.json()).toEqual({ error: { code: "not_found", message: "Not found" } });
    }
    const acmeFiles = (await call("GET", "/api/library/files", host("acme"))).json().items;
    expect(acmeFiles.map((item: { id: string }) => item.id)).not.toContain(file.id);
    const acmeFolders = (await call("GET", "/api/library/folders", host("acme"))).json().items;
    expect(acmeFolders).toEqual([]);
    expect((await call("GET", `${url}/preview`, host("beta"))).statusCode).toBe(200);
  });

  it("never offers, or accepts, another agency's people, clients or folders", async () => {
    const [betaClient] = await clientsOf("beta");
    const betaDirector = (await call("GET", "/api/auth/me", host("beta"))).json().id;
    const folder = (
      await call("POST", "/api/library/folders", host("beta"), { name: "آخر" })
    ).json();
    const options = (await call("GET", "/api/library/audience-options", host("acme"))).json();
    const offered = [...options.people, ...options.clients].map((o: { id: string }) => o.id);
    expect(offered).not.toContain(betaDirector);
    expect(offered).not.toContain(betaClient!.id);
    const acme = uploader(testApp, "acme");
    const named = await acme.send(cookies.acme!, { team: people(betaDirector) });
    expect(named.statusCode).toBe(400);
    expect((await acme.send(cookies.acme!, { folderId: folder.id })).statusCode).toBe(404);
    const mine = await acme.upload(cookies.acme!, { name: "acme.pdf" });
    const cross = await call("PUT", `/api/library/files/${mine.id}/audience`, host("acme"), {
      team: PRIVATE,
      clientIds: [betaClient!.id],
    });
    expect(cross.statusCode).toBe(404);
  });

  it("never shows a client another agency's shared files", async () => {
    const beta = uploader(testApp, "beta");
    const file = await beta.upload(cookies.beta!, { name: "للعميل.pdf" });
    const [betaClient] = await clientsOf("beta");
    await call("PUT", `/api/library/files/${file.id}/audience`, host("beta"), {
      team: PRIVATE,
      clientIds: [betaClient!.id],
    });
    const acmeClient = await signIn(testApp.app, "acme", undefined, "client@acme.test");
    const asClient = (method: "GET" | "POST", url: string) =>
      testApp.app.inject({
        method,
        url,
        headers: { host: host("acme"), origin: originOf("acme"), cookie: acmeClient },
      });
    const shared = (await asClient("GET", "/api/library/shared")).json().items;
    expect(shared.map((item: { id: string }) => item.id)).not.toContain(file.id);
    expect((await asClient("POST", `/api/library/shared/${file.id}/seen`)).statusCode).toBe(404);
    expect((await asClient("GET", `/api/library/files/${file.id}/preview`)).statusCode).toBe(404);
  });
});

describe("forms across agencies", () => {
  const question = {
    id: null,
    type: "text",
    prompt: "What do you sell?",
    required: true,
    options: [],
    single: false,
  };
  const body = (clientId: string) => ({
    clientId,
    title: "Isolation form",
    description: null,
    sections: [{ title: null, questions: [question] }],
  });

  it("can't see, change, decide on or answer another agency's form", async () => {
    const [client] = await clientsOf("beta");
    const created = await call("POST", "/api/forms", host("beta"), body(client!.id));
    expect(created.statusCode).toBe(201);
    const form = created.json();
    const url = `/api/forms/${form.id}`;
    const mine = `/api/me/forms/${form.id}`;
    const asClient = caller(testApp.app);
    const clientCookie = await signInAs(testApp.app, "client");
    const answers = { version: form.version, answers: [] };
    const attempts = await Promise.all([
      call("GET", url, host("acme")),
      call("PUT", url, host("acme"), { ...body(client!.id), version: form.version }),
      call("POST", `${url}/approve`, host("acme"), { version: form.version }),
      call("POST", `${url}/return`, host("acme"), { version: form.version, note: "no" }),
      call("POST", `${url}/withdraw`, host("acme"), { version: form.version }),
      call("GET", `${url}/response`, host("acme")),
      call("GET", `${url}/export`, host("acme")),
      call("GET", `${url}/files/${form.id}`, host("acme")),
      call("GET", `/api/clients/${client!.id}/forms`, host("acme")),
      asClient(clientCookie, "GET", mine),
      asClient(clientCookie, "PUT", `${mine}/draft`, { answers: {} }),
      asClient(clientCookie, "POST", `${mine}/submit`, answers),
      asClient(clientCookie, "POST", `${mine}/questions/${form.sections[0].questions[0].id}/file`),
      asClient(clientCookie, "GET", `${mine}/files/${form.id}`),
    ]);
    expect(attempts.map((res) => res.statusCode)).toEqual(attempts.map(() => 404));
    const listed = (await call("GET", "/api/forms", host("acme"))).json();
    expect(listed.items.map((item: { id: string }) => item.id)).not.toContain(form.id);
    expect(listed.clients.map((item: { id: string }) => item.id)).not.toContain(client!.id);
    const own = (await asClient(clientCookie, "GET", "/api/me/forms")).json().items;
    expect(own.map((item: { id: string }) => item.id)).not.toContain(form.id);
    expect((await call("GET", url, host("beta"))).json().version).toBe(form.version);
  });

  it("can't build for another agency's client", async () => {
    const [client] = await clientsOf("beta");
    const res = await call("POST", "/api/forms", host("acme"), body(client!.id));
    expect(res.statusCode).toBe(404);
    const options = (await call("GET", "/api/forms/clients", host("acme"))).json().items;
    expect(options.map((item: { id: string }) => item.id)).not.toContain(client!.id);
  });

  it("can't take another agency's question into its own form", async () => {
    const [betaClient] = await clientsOf("beta");
    const [acmeClient] = await clientsOf("acme");
    const theirs = (await call("POST", "/api/forms", host("beta"), body(betaClient!.id))).json();
    const mine = (await call("POST", "/api/forms", host("acme"), body(acmeClient!.id))).json();
    const stolen = { ...question, id: theirs.sections[0].questions[0].id };
    const res = await call("PUT", `/api/forms/${mine.id}`, host("acme"), {
      ...body(acmeClient!.id),
      version: mine.version,
      sections: [{ title: null, questions: [stolen] }],
    });
    expect(res.statusCode).toBe(400);
  });
});
