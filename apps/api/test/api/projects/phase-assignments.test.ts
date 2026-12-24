import { describe, expect, it } from "vitest";
import { and, auditEvents, eq, phaseAssignmentEvents, users, withTenant } from "@cpsdesk/db";
import { phaseFixture } from "./phase-fixture";

const fixture = phaseFixture();

describe("teammates (W-02)", () => {
  it("come only from the project's people", async () => {
    const { f, manager, ids, newProject, phaseBody, base } = fixture();
    const outsider = await f.staff("admin", "Not On Project");
    const res = await f.call(
      manager,
      "POST",
      base(),
      phaseBody({ teammates: [{ userId: outsider.id }] }),
    );
    expect(res.statusCode).toBe(400);

    const withMember = await newProject({ memberIds: [outsider.id] });
    const options = (await f.call(manager, "GET", `${base(withMember)}/team-options`)).json();
    expect(options.people.map((p: { id: string }) => p.id)).toEqual(
      expect.arrayContaining([outsider.id, ids.manager, ids.superAdmin, ids.admin]),
    );
    const ok = await f.call(
      manager,
      "POST",
      base(withMember),
      phaseBody({ teammates: [{ userId: outsider.id }] }),
    );
    expect(ok.statusCode).toBe(201);
  });

  it("keeps mixed status edits and individual histories scoped to the edited phase", async () => {
    const { f, manager, ids, addPhase, getPhase, editPhase } = fixture();
    const teammates = [ids.superAdmin, ids.admin, ids.manager].map((userId) => ({ userId }));
    const id = await addPhase(manager, { teammates });
    const other = await addPhase(manager, { teammates });
    const changes = teammates.map(({ userId }) => ({
      userId,
      status: userId === ids.manager ? "in_progress" : "done",
    }));
    const edited = await editPhase(manager, id, { teammates: changes });
    expect(edited.statusCode, edited.body).toBe(200);
    for (const { userId, status } of changes) {
      expect(edited.json().teammates).toContainEqual(
        expect.objectContaining({ id: userId, status }),
      );
    }
    const untouched = (await getPhase(manager, other)).json();
    expect(untouched.teammates.map((t: { status: string }) => t.status)).toEqual([
      "todo",
      "todo",
      "todo",
    ]);
    const history = await withTenant(f.owner.db, f.acmeId, (tx) =>
      tx
        .select({ userId: phaseAssignmentEvents.userId, status: phaseAssignmentEvents.status })
        .from(phaseAssignmentEvents)
        .where(eq(phaseAssignmentEvents.phaseId, id)),
    );
    expect(history).toHaveLength(6);
    expect(history).toEqual(expect.arrayContaining(changes));
  });

  it("are recorded as new only once (W-16)", async () => {
    const { f, manager, superAdmin, ids, base, addPhase, getPhase, editPhase } = fixture();
    const id = await addPhase(manager, { teammates: [{ userId: ids.superAdmin }] });
    await f.call(superAdmin, "PUT", `${base()}/${id}/my-note`, { workNote: "Still here" });
    await editPhase(manager, id, {
      teammates: [{ userId: ids.superAdmin }, { userId: ids.admin }],
    });
    await editPhase(manager, id, { title: "Saved again" });
    const added = await withTenant(f.owner.db, f.acmeId, (tx) =>
      tx
        .select({ after: auditEvents.after })
        .from(auditEvents)
        .where(and(eq(auditEvents.action, "phase.teammates_added"), eq(auditEvents.targetId, id)))
        .orderBy(auditEvents.createdAt),
    );
    expect(added.map((row) => row.after)).toEqual([
      { userIds: [ids.superAdmin] },
      { userIds: [ids.admin] },
    ]);
    const phase = (await getPhase(manager, id)).json();
    expect(phase.teammates.find((t: { id: string }) => t.id === ids.superAdmin).workNote).toBe(
      "Still here",
    );
  });
});

describe("each person's assignment note", () => {
  it("is the editor's to set, keep and clear, apart from the person's own note", async () => {
    const { f, manager, superAdmin, ids, base, addPhase, getPhase, editPhase } = fixture();
    const userId = ids.superAdmin;
    const id = await addPhase(manager, {
      teammates: [{ userId, assignmentNote: "  Draw the hero  " }],
    });
    await f.call(superAdmin, "PUT", `${base()}/${id}/my-note`, { workNote: "On it" });
    const person = async () => (await getPhase(superAdmin, id)).json().teammates[0];
    expect(await person()).toMatchObject({ assignmentNote: "Draw the hero", workNote: "On it" });

    await editPhase(manager, id, { teammates: [{ userId }] });
    expect(await person()).toMatchObject({ assignmentNote: "Draw the hero", workNote: "On it" });

    await editPhase(manager, id, { teammates: [{ userId, assignmentNote: "" }] });
    expect(await person()).toMatchObject({ assignmentNote: null, workNote: "On it" });

    const tooLong = await editPhase(manager, id, {
      teammates: [{ userId, assignmentNote: "x".repeat(2001) }],
    });
    expect(tooLong.statusCode).toBe(400);
  });
});

describe("each person's own note", () => {
  it("is written by that person only, and an editor's save keeps it", async () => {
    const { f, manager, superAdmin, ids, base, addPhase, getPhase, editPhase } = fixture();
    const id = await addPhase(manager, { teammates: [{ userId: ids.superAdmin }] });
    const note = (cookie: string, workNote: string | null) =>
      f.call(cookie, "PUT", `${base()}/${id}/my-note`, { workNote });

    expect((await note(manager, "Written for them")).statusCode).toBe(403);
    const mine = await note(superAdmin, "  Draws the hero  ");
    expect(mine.statusCode).toBe(200);
    expect(mine.json().teammates[0].workNote).toBe("Draws the hero");

    await editPhase(manager, id, {
      teammates: [{ userId: ids.superAdmin, workNote: "Overwritten?" }],
    });
    expect((await getPhase(manager, id)).json().teammates[0].workNote).toBe("Draws the hero");
    expect((await note(superAdmin, "")).json().teammates[0].workNote).toBeNull();
  });

  it("answers 404 for a phase the person can't see", async () => {
    const { f, superAdmin, base } = fixture();
    const res = await f.call(superAdmin, "PUT", `${base()}/${crypto.randomUUID()}/my-note`, {
      workNote: "x",
    });
    expect(res.statusCode).toBe(404);
  });
});

describe("each person's own status", () => {
  it("is set by that person only, and completes the phase when everyone active is done", async () => {
    const { f, manager, superAdmin, admin, ids, base, addPhase } = fixture();
    const id = await addPhase(manager, {
      teammates: [{ userId: ids.superAdmin }, { userId: ids.admin }],
    });
    const mine = (cookie: string, status: string) =>
      f.call(cookie, "PUT", `${base()}/${id}/my-status`, { status });

    expect((await mine(manager, "done")).statusCode).toBe(403);
    const first = await mine(superAdmin, "done");
    expect(first.statusCode).toBe(200);
    expect(first.json().isComplete).toBe(false);
    const second = await mine(admin, "done");
    expect(second.json().isComplete).toBe(true);
    expect((await mine(admin, "in_progress")).json().isComplete).toBe(false);
  });

  it("can be set by the phase's editor, kept when left out, and completes the phase", async () => {
    const { f, manager, ids, addPhase, getPhase, editPhase } = fixture();
    const id = await addPhase(manager, {
      teammates: [{ userId: ids.superAdmin, status: "in_progress" }],
    });
    expect((await getPhase(manager, id)).json().teammates[0].status).toBe("in_progress");

    const marked = await editPhase(manager, id, {
      teammates: [{ userId: ids.superAdmin, status: "done" }],
    });
    expect(marked.statusCode, marked.body).toBe(200);
    expect(marked.json()).toMatchObject({ isComplete: true, teammates: [{ status: "done" }] });

    const kept = await editPhase(manager, id, { teammates: [{ userId: ids.superAdmin }] });
    expect(kept.json().teammates[0].status).toBe("done");

    const history = await withTenant(f.owner.db, f.acmeId, (tx) =>
      tx
        .select({ status: phaseAssignmentEvents.status })
        .from(phaseAssignmentEvents)
        .where(eq(phaseAssignmentEvents.phaseId, id))
        .orderBy(phaseAssignmentEvents.changedAt),
    );
    expect(history.map((row) => row.status)).toEqual(["in_progress", "done"]);
  });

  it("doesn't wait for people who were deactivated (D-02)", async () => {
    const { f, manager, superAdmin, ids, newProject, base, addPhase } = fixture();
    const leaver = await f.staff("admin", "Leaving Soon");
    const project = await newProject({ memberIds: [leaver.id] });
    const id = await addPhase(
      manager,
      {
        teammates: [{ userId: ids.superAdmin }, { userId: leaver.id }],
      },
      project,
    );
    await withTenant(f.owner.db, f.acmeId, (tx) =>
      tx.update(users).set({ status: "deactivated" }).where(eq(users.id, leaver.id)),
    );
    const res = await f.call(superAdmin, "PUT", `${base(project)}/${id}/my-status`, {
      status: "done",
    });
    expect(res.json().isComplete).toBe(true);
  });
});
