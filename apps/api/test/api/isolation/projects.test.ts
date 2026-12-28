import { describe, expect, it } from "vitest";
import { multipartFile } from "../support/multipart";
import { hostOf as host, originOf } from "../support/test-app";
import { twoAgencies } from "../support/two-agencies";

const agencies = twoAgencies();
const { cookies, call, clientsOf } = agencies;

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

  const seen = { roundId: "00000000-0000-4000-8000-000000000000", revision: 1 };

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
      ["PUT", `${one}/my-part`, { status: "done", workNote: null }],
      ["PUT", `${one}/my-status`, { status: "done" }],
      ["PUT", `${one}/my-estimate`, { estimateMinutes: 30 }],
      ["PUT", `${one}/my-note`, { workNote: "From another agency" }],
      ["POST", `${one}/approval`, { note: null }],
      ["DELETE", `${one}/approval`, undefined],
      ["POST", `${one}/approval/answer`, { answer: "approved", comment: null, ...seen }],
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
      agencies.testApp.app.inject({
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

describe("client schedules across agencies", () => {
  it("never shows another agency's client", async () => {
    const [betaClient] = await clientsOf("beta");
    const url = `/api/clients/${betaClient!.id}/schedule?month=2026-01`;
    expect((await call("GET", url, host("acme"))).statusCode).toBe(404);
    expect((await call("GET", url, host("beta"))).statusCode).toBe(200);
  });
});
