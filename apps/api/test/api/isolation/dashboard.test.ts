import { describe, expect, it } from "vitest";
import { hostOf as host, originOf, signIn } from "../support/test-app";
import { twoAgencies } from "../support/two-agencies";

const agencies = twoAgencies();
const { cookies, call, clientsOf } = agencies;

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

  it("lists only the host's reports", async () => {
    const report = await call("POST", "/api/activity-reports", host("beta"), {
      title: "Beta-only report",
      reviewerIds: [],
      activities: [],
      endOfDay: { outstanding: null, priorities: null, challenges: null, challengePriority: null },
    });
    const { id } = report.json();
    const reportsOn = async (subdomain: string) =>
      (await call("GET", "/api/dashboard/my-work", host(subdomain)))
        .json()
        .items.map((i: { reportId?: string }) => i.reportId);
    expect(await reportsOn("beta")).toContain(id);
    expect(await reportsOn("acme")).not.toContain(id);
  });

  it("shows a client only their own agency's updates on the calendar", async () => {
    await betaWork();
    const range = "/api/dashboard/calendar?from=2020-01-01&to=2020-01-31";
    const asClient = (subdomain: string, cookie: string) =>
      agencies.testApp.app.inject({
        method: "GET",
        url: range,
        headers: { host: host(subdomain), origin: originOf(subdomain), cookie },
      });
    const acmeClient = await signIn(agencies.testApp.app, "acme", undefined, "client@acme.test");
    const titles = (await asClient("acme", acmeClient))
      .json()
      .items.map((i: { title: string }) => i.title);
    expect(titles).not.toContain("Beta-only phase");
    expect((await asClient("beta", acmeClient)).statusCode).toBe(401);
  });

  it("won't answer one agency's session on another agency's host", async () => {
    const res = await agencies.testApp.app.inject({
      method: "GET",
      url: "/api/dashboard/my-work",
      headers: { host: host("beta"), origin: originOf("beta"), cookie: cookies.acme },
    });
    expect(res.statusCode).toBe(401);
  });
});
