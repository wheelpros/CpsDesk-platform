import { describe, expect, it, vi } from "vitest";
import { contentTestbed, createPost } from "../content/content-testbed";
import { projectBody } from "../support/project-fixtures";
import { freshAddress, hostOf, originOf } from "../support/test-app";

const bed = contentTestbed();

type Notice = {
  type: string;
  params: Record<string, string>;
  target: { id: string };
  gone: boolean;
};
const noticesOf = async (cookie: string): Promise<Notice[]> =>
  (await bed.f.call(cookie, "GET", "/api/notifications")).json().items;
const newest = async (cookie: string, type: string) =>
  (await noticesOf(cookie)).find((notice) => notice.type === type);

describe("content approval", () => {
  it("asks the client's owner, then tells whoever asked how they answered", async () => {
    const id = await createPost(bed, bed.as.superAdmin, { title: "Spring reel" });
    await bed.f.call(bed.as.superAdmin, "POST", `/api/content/${id}/approval`, { note: null });
    expect(await newest(bed.as.client, "content.awaiting_approval")).toMatchObject({
      params: { title: "Spring reel" },
      target: { id },
    });

    await bed.f.call(bed.as.client, "POST", `/api/content/${id}/approval/answer`, {
      answer: "approved",
      comment: null,
    });
    expect(await newest(bed.as.superAdmin, "content.approved")).toMatchObject({
      params: { title: "Spring reel", actor: expect.any(String) },
    });
  });
});

describe("projects", () => {
  it("tell new members once, and the client's owner when a phase goes live", async () => {
    const created = await bed.f.call(
      bed.as.director,
      "POST",
      "/api/projects",
      projectBody(bed.f.northwind, { title: "Brand refresh", memberIds: [bed.ids.admin] }),
    );
    const projectId = created.json().id;
    expect(await newest(bed.as.admin, "projects.added_to_team")).toMatchObject({
      params: { project: "Brand refresh" },
      target: { id: projectId },
    });

    const phase = await bed.f.call(bed.as.director, "POST", `/api/projects/${projectId}/phases`, {
      title: "Moodboard",
      link: null,
      description: "",
      date: null,
      time: null,
      dueDate: null,
      priority: "medium",
      notes: "",
      publishNow: true,
      teammates: [],
    });
    expect(phase.statusCode, phase.body).toBe(201);
    expect(await newest(bed.as.client, "projects.phase_published")).toMatchObject({
      params: { project: "Brand refresh", phase: "Moodboard" },
      target: { id: phase.json().id },
    });

    const removed = await bed.f.call(bed.as.director, "DELETE", `/api/projects/${projectId}`, {
      confirm: "DELETE",
    });
    expect(removed.statusCode, removed.body).toBe(204);
    expect((await newest(bed.as.admin, "projects.added_to_team"))?.gone).toBe(true);
  });
});

describe("clients", () => {
  it("tell a new account manager which client is theirs", async () => {
    const newcomer = await bed.f.staff("account_manager", "Nadia Newcomer");
    const res = await bed.f.call(bed.as.director, "POST", `/api/clients/${bed.f.blueDune}/staff`, {
      userId: newcomer.id,
    });
    expect(res.statusCode, res.body).toBeLessThan(300);
    expect(await newest(newcomer.cookie, "clients.manager_assigned")).toMatchObject({
      params: { client: "Blue Dune Cafe" },
      target: { id: bed.f.blueDune },
    });
  });

  it("tell approvers about a sign-up waiting for them", async () => {
    await bed.testApp.app.inject({
      method: "POST",
      url: "/api/sign-up",
      headers: { host: hostOf("acme"), origin: originOf("acme") },
      payload: {
        name: "Huda Ali",
        email: "huda@desert-rose.test",
        company: "Desert Rose",
        password: "a-long-enough-passphrase",
        locale: "en",
      },
      remoteAddress: freshAddress(),
    });
    await vi.waitFor(async () =>
      expect(await newest(bed.as.director, "clients.sign_up_waiting")).toMatchObject({
        params: { name: "Huda Ali", company: "Desert Rose" },
      }),
    );
  });
});
