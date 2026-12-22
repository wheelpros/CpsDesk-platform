import { describe, expect, it } from "vitest";
import { signInAs } from "../support/people";
import { phaseFixture } from "./phase-fixture";

const fixture = phaseFixture();

const put = (cookie: string, id: string, part: "estimate" | "status", body: object) => {
  const { f, base } = fixture();
  return f.call(cookie, "PUT", `${base()}/${id}/my-${part}`, body);
};
const estimate = (cookie: string, id: string, estimateMinutes: number) =>
  put(cookie, id, "estimate", { estimateMinutes });

async function assigned(requireEstimate?: boolean) {
  const { manager, ids, addPhase } = fixture();
  return addPhase(manager, { teammates: [{ userId: ids.admin, requireEstimate }] });
}

describe("an estimate the phase asks for", () => {
  it.each(["in_progress", "done"])("comes before the part is %s", async (status) => {
    const { admin } = fixture();
    const id = await assigned(true);
    expect((await put(admin, id, "status", { status })).statusCode).toBe(422);
    const started = await put(admin, id, "status", { status, estimateMinutes: 90 });
    expect(started.statusCode, started.body).toBe(200);
    expect(started.json().teammates[0]).toMatchObject({
      status,
      requireEstimate: true,
      estimateMinutes: 90,
    });
  });

  it("isn't asked again once given, nor kept from someone who wasn't asked", async () => {
    const { admin } = fixture();
    const asked = await assigned(true);
    await put(admin, asked, "status", { status: "in_progress", estimateMinutes: 90 });
    const done = await put(admin, asked, "status", { status: "done", estimateMinutes: 5 });
    expect(done.json().teammates[0]).toMatchObject({ status: "done", estimateMinutes: 90 });

    const free = await assigned();
    const started = await put(admin, free, "status", { status: "in_progress", estimateMinutes: 5 });
    expect(started.json().teammates[0]).toMatchObject({ estimateMinutes: null });
  });

  it("stays asked for, with its answer, when an edit leaves it out", async () => {
    const { manager, admin, ids, editPhase } = fixture();
    const id = await assigned(true);
    await put(admin, id, "status", { status: "in_progress", estimateMinutes: 90 });
    const kept = await editPhase(manager, id, { teammates: [{ userId: ids.admin }] });
    expect(kept.json().teammates[0]).toMatchObject({ requireEstimate: true, estimateMinutes: 90 });
    const dropped = await editPhase(manager, id, {
      teammates: [{ userId: ids.admin, requireEstimate: false }],
    });
    expect(dropped.json().teammates[0]).toMatchObject({ requireEstimate: false });
  });

  it("never holds up the phase's editor", async () => {
    const { manager, ids, editPhase } = fixture();
    const id = await assigned(true);
    const edited = await editPhase(manager, id, {
      teammates: [{ userId: ids.admin, status: "in_progress" }],
    });
    expect(edited.json().teammates[0]).toMatchObject({
      status: "in_progress",
      estimateMinutes: null,
    });
  });
});

describe("my estimate on a phase", () => {
  it("is added and changed while my part is in progress, and both are audited", async () => {
    const { f, director, admin } = fixture();
    const id = await assigned();
    expect((await estimate(admin, id, 30)).statusCode).toBe(409);
    await put(admin, id, "status", { status: "in_progress" });
    expect((await estimate(admin, id, 45)).json().teammates[0].estimateMinutes).toBe(45);
    expect((await estimate(admin, id, 120)).json().teammates[0].estimateMinutes).toBe(120);
    await put(admin, id, "status", { status: "done" });
    expect((await estimate(admin, id, 30)).statusCode).toBe(409);

    const trail = await f.call(director, "GET", "/api/audit-events");
    const changes = trail
      .json()
      .items.filter((event: { action: string }) => event.action === "phase.own_estimate_changed")
      .flatMap((event: { changes: object[] }) => event.changes);
    expect(changes).toEqual([
      expect.objectContaining({ field: "estimateMinutes", before: 45, after: 120 }),
      expect.objectContaining({ field: "estimateMinutes", before: null, after: 45 }),
    ]);
  });

  it("belongs to the teammate alone, and takes whole minutes", async () => {
    const { manager, admin } = fixture();
    const id = await assigned();
    await put(admin, id, "status", { status: "in_progress" });
    expect((await estimate(manager, id, 30)).statusCode).toBe(403);
    for (const minutes of [0, -5, 1.5]) {
      expect((await estimate(admin, id, minutes)).statusCode).toBe(400);
    }
  });
});

describe("a project's total estimated time", () => {
  it("adds up every phase the viewer sees and counts who hasn't answered", async () => {
    const { f, testApp, manager, admin, superAdmin, ids, newProject, addPhase, base } = fixture();
    const project = await newProject();
    const asked = (...userIds: string[]) =>
      userIds.map((userId) => ({ userId, requireEstimate: true }));
    const first = await addPhase(manager, { teammates: asked(ids.admin, ids.superAdmin) }, project);
    const draft = await addPhase(
      manager,
      { publishNow: false, teammates: asked(ids.superAdmin) },
      project,
    );
    const start = (cookie: string, id: string, estimateMinutes: number) =>
      f.call(cookie, "PUT", `${base(project)}/${id}/my-status`, {
        status: "in_progress",
        estimateMinutes,
      });
    await start(admin, first, 90);
    const estimateFor = async (cookie: string) =>
      (await f.call(cookie, "GET", `/api/projects/${project}`)).json().estimate;
    expect(await estimateFor(manager)).toEqual({ minutes: 90, missing: 2 });
    await start(superAdmin, first, 60);
    expect(await estimateFor(manager)).toEqual({ minutes: 150, missing: 1 });

    // The draft counts only for those who can open it.
    const canOpen = (await f.call(admin, "GET", `${base(project)}/${draft}`)).statusCode === 200;
    expect(await estimateFor(admin)).toEqual({ minutes: 150, missing: canOpen ? 1 : 0 });

    const client = await signInAs(testApp.app, "client");
    const seen = await f.call(client, "GET", `/api/projects/${project}`);
    expect(seen.body).not.toMatch(/estimate/i);
    const phase = await f.call(client, "GET", `${base(project)}/${first}`);
    expect(phase.body).not.toMatch(/estimate/i);
  });
});
