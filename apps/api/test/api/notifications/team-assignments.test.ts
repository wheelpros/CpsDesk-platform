import { describe, expect, it } from "vitest";
import { contentTestbed, createPost, getPost, postBody } from "../content/content-testbed";
import { projectBody } from "../support/project-fixtures";
import { newestNotice, noticesOf } from "./notices";

const bed = contentTestbed();

const on = (...ids: string[]) => ids.map((userId) => ({ userId }));
const about = async (cookie: string, type: string, id: string) =>
  (await noticesOf(bed, cookie, type)).filter((notice) => notice.target.id === id);
const ok = async (response: ReturnType<typeof bed.f.call>) => {
  const res = await response;
  expect(res.statusCode, res.body).toBeLessThan(300);
  return res;
};
const confirm = { confirm: "DELETE" };

describe("content.assigned", () => {
  const type = "content.assigned";
  const update = async (id: string, overrides: Record<string, unknown>) => {
    const { version } = (await getPost(bed, bed.as.manager, id)).json();
    const body = postBody(bed, { publishNow: true, ...overrides, version });
    await ok(bed.f.call(bed.as.manager, "PATCH", `/api/content/${id}`, body));
  };

  it("tells each newcomer once, never the actor, and goes with the post", async () => {
    const id = await createPost(bed, bed.as.manager, {
      title: "Launch reel",
      publishNow: true,
      teammates: on(bed.ids.admin, bed.ids.manager),
    });
    expect(await about(bed.as.admin, type, id)).toMatchObject([
      { params: { title: "Launch reel", actor: expect.any(String) }, gone: false },
    ]);
    expect(await about(bed.as.manager, type, id)).toEqual([]);

    await update(id, { teammates: on(bed.ids.admin, bed.ids.manager, bed.ids.superAdmin) });
    expect(await about(bed.as.admin, type, id)).toHaveLength(1);
    expect(await about(bed.as.superAdmin, type, id)).toHaveLength(1);

    await ok(bed.f.call(bed.as.manager, "DELETE", `/api/content/${id}`, confirm));
    expect(await about(bed.as.admin, type, id)).toMatchObject([{ gone: true }]);
  });

  it("comes with a draft, which the team can open, and isn't repeated once it is published", async () => {
    const id = await createPost(bed, bed.as.superAdmin, { teammates: on(bed.ids.admin) });
    expect(await about(bed.as.admin, type, id)).toHaveLength(1);
    await update(id, { teammates: on(bed.ids.admin) });
    expect(await about(bed.as.admin, type, id)).toHaveLength(1);
  });

  it("isn't repeated when the same create is tried again", async () => {
    const body = postBody(bed, {
      publishNow: true,
      teammates: on(bed.ids.admin),
      idempotencyKey: crypto.randomUUID(),
    });
    const first = await ok(bed.f.call(bed.as.manager, "POST", "/api/content", body));
    await ok(bed.f.call(bed.as.manager, "POST", "/api/content", body));
    expect(await about(bed.as.admin, type, first.json().id)).toHaveLength(1);
  });
});

async function createProject(overrides: Record<string, unknown>) {
  const body = projectBody(bed.f.northwind, overrides);
  return (await ok(bed.f.call(bed.as.director, "POST", "/api/projects", body))).json().id as string;
}

describe("projects.phase_assigned", () => {
  const type = "projects.phase_assigned";
  const phaseBody = (overrides: Record<string, unknown>) => ({
    title: "Wireframes",
    link: null,
    description: "",
    date: null,
    time: null,
    dueDate: null,
    priority: "medium",
    notes: "",
    publishNow: true,
    teammates: [],
    ...overrides,
  });

  it("tells each newcomer once, on a draft too, and goes with the phase", async () => {
    const projectId = await createProject({
      title: "App redesign",
      memberIds: [bed.ids.admin, bed.ids.superAdmin, bed.ids.director],
    });
    const phases = `/api/projects/${projectId}/phases`;
    const draft = phaseBody({ publishNow: false, teammates: on(bed.ids.admin, bed.ids.director) });
    const id = (await ok(bed.f.call(bed.as.director, "POST", phases, draft))).json().id;
    expect(await about(bed.as.admin, type, id)).toHaveLength(1);

    const update = async (teammates: object[]) => {
      const { version } = (await bed.f.call(bed.as.director, "GET", `${phases}/${id}`)).json();
      const body = { ...phaseBody({ teammates }), version };
      await ok(bed.f.call(bed.as.director, "PATCH", `${phases}/${id}`, body));
    };
    await update(on(bed.ids.admin, bed.ids.director));
    expect(await about(bed.as.admin, type, id)).toMatchObject([
      { params: { project: "App redesign", phase: "Wireframes", projectId } },
    ]);
    expect(await about(bed.as.director, type, id)).toEqual([]);

    await update(on(bed.ids.admin, bed.ids.superAdmin));
    expect(await about(bed.as.admin, type, id)).toHaveLength(1);
    expect(await about(bed.as.superAdmin, type, id)).toHaveLength(1);

    await ok(bed.f.call(bed.as.director, "DELETE", `${phases}/${id}`, confirm));
    expect(await about(bed.as.admin, type, id)).toMatchObject([{ gone: true }]);
  });
});

describe("projects.manager_assigned", () => {
  const type = "projects.manager_assigned";

  it("tells a new manager once, not whoever took the project on themselves", async () => {
    const other = await bed.f.staff("account_manager", "Maha Manager");
    const id = await createProject({ title: "Rebrand", managerId: bed.ids.manager });
    expect(await about(bed.as.manager, type, id)).toMatchObject([
      { params: { project: "Rebrand", actor: expect.any(String) } },
    ]);

    const update = async (cookie: string, managerId: string) => {
      const { version } = (await bed.f.call(cookie, "GET", `/api/projects/${id}`)).json();
      const body = { ...projectBody(bed.f.northwind, { title: "Rebrand", managerId }), version };
      await ok(bed.f.call(cookie, "PATCH", `/api/projects/${id}`, body));
    };
    await update(bed.as.director, bed.ids.manager);
    expect(await about(bed.as.manager, type, id)).toHaveLength(1);
    await update(bed.as.manager, other.id);
    expect(await about(other.cookie, type, id)).toHaveLength(1);
    await bed.f.grant(bed.ids.manager, "projects.manage_any");
    await update(bed.as.manager, bed.ids.manager);
    expect(await about(bed.as.manager, type, id)).toHaveLength(1);

    await ok(bed.f.call(bed.as.director, "DELETE", `/api/projects/${id}`, confirm));
    expect(await about(other.cookie, type, id)).toMatchObject([{ gone: true }]);
  });
});

describe("clients.team_added", () => {
  const add = (userId: string) =>
    ok(bed.f.call(bed.as.director, "POST", `/api/clients/${bed.f.blueDune}/staff`, { userId }));

  it.each(["admin", "super_admin"] as const)("tells a new %s once", async (role) => {
    const person = await bed.f.staff(role, `New ${role}`);
    await add(person.id);
    await add(person.id);
    expect(await about(person.cookie, "clients.team_added", bed.f.blueDune)).toMatchObject([
      { params: { client: "Blue Dune Cafe", actor: expect.any(String) } },
    ]);
  });

  it("leaves a new account manager with their own notice", async () => {
    const person = await bed.f.staff("account_manager", "New Manager");
    await add(person.id);
    expect(await newestNotice(bed, person.cookie, "clients.team_added")).toBeUndefined();
    expect(await about(person.cookie, "clients.manager_assigned", bed.f.blueDune)).toHaveLength(1);
  });
});
