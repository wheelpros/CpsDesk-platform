import { describe, expect, it } from "vitest";
import { myWorkSchema, teamWorkSchema } from "@cpsdesk/contracts";
import { inquiryFixtures } from "../support/inquiry-fixtures";
import { hostOf as host, originOf, signIn } from "../support/test-app";
import { twoAgencies } from "../support/two-agencies";

const agencies = twoAgencies();
const { cookies, call, clientsOf } = agencies;

async function directorTasks(subdomain: string) {
  const use = inquiryFixtures(agencies.testApp, subdomain);
  const director = cookies[subdomain]!;
  const directorId = await use.idOf(director);
  const post = {
    title: "Launch post",
    clientId: null,
    platform: "Instagram",
    type: "social",
    shape: "square",
    caption: "<p>Launch</p>",
    link: null,
    priority: "medium",
    dueDate: null,
    notes: null,
    date: null,
    time: null,
    publishNow: true,
    teammates: [{ userId: directorId }],
  };
  const created = await call("POST", "/api/content", host(subdomain), post);
  expect(created.statusCode, created.body).toBe(201);
  const { id: postId } = created.json<{ id: string }>();
  const inquiry = await use.create(director, { ownerUserId: directorId });
  await use.submit(inquiry, { name: "Launch lead" });
  const lead = await use.latestLead(director, inquiry);
  return { post, postId, leadId: lead.id };
}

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

  it("keeps posts and new leads separate in both personal and team tasks", async () => {
    const acme = await directorTasks("acme");
    const beta = await directorTasks("beta");
    const fixturePosts = [acme.postId, beta.postId];
    const fixtureLeads = [acme.leadId, beta.leadId];

    async function checkTasks(subdomain: string, postIds: string[], leadIds: string[]) {
      const mine = await call("GET", "/api/dashboard/my-work", host(subdomain));
      const team = await call("GET", "/api/dashboard/team-work", host(subdomain));
      expect(mine.statusCode).toBe(200);
      expect(team.statusCode).toBe(200);
      const views = {
        mine: myWorkSchema.parse(mine.json()),
        team: teamWorkSchema.parse(team.json()),
      };
      for (const [view, work] of Object.entries(views)) {
        const posts = work.items.flatMap((item) => (item.type === "content" ? [item.postId] : []));
        const leads = work.items.flatMap((item) => (item.type === "inquiry" ? [item.leadId] : []));
        expect(
          posts.filter((id) => fixturePosts.includes(id)),
          `${subdomain} ${view} posts`,
        ).toEqual(postIds);
        expect(
          leads.filter((id) => fixtureLeads.includes(id)),
          `${subdomain} ${view} leads`,
        ).toEqual(leadIds);
      }
    }

    await checkTasks("acme", [acme.postId], [acme.leadId]);
    await checkTasks("beta", [beta.postId], [beta.leadId]);

    const path = `/api/content/${acme.postId}`;
    const current = await call("GET", path, host("acme"));
    expect(current.statusCode).toBe(200);
    const unassigned = await call("PATCH", path, host("acme"), {
      ...acme.post,
      version: current.json().version,
      teammates: [],
    });
    expect(unassigned.statusCode, unassigned.body).toBe(200);
    const contacted = await call(
      "POST",
      `/api/inquiries/leads/${beta.leadId}/status`,
      host("beta"),
      {
        status: "contacted",
      },
    );
    expect(contacted.statusCode, contacted.body).toBe(200);

    await checkTasks("acme", [], [acme.leadId]);
    await checkTasks("beta", [beta.postId], []);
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
