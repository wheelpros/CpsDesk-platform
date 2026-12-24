import { and, auditEvents, eq, withTenant } from "@cpsdesk/db";
import { describe, expect, it } from "vitest";
import { contentTestbed, createPost, getPost, postBody } from "./content-testbed";

const bed = contentTestbed();

const save = (cookie: string, id: string, version: number, teammates: object[]) =>
  bed.f.call(cookie, "PATCH", `/api/content/${id}`, { ...postBody(bed, { teammates }), version });

const setMine = (cookie: string, id: string, status: string) =>
  bed.f.call(cookie, "PUT", `/api/content/${id}/my-status`, { status });

const auditOf = (id: string, action: string) =>
  withTenant(bed.f.owner.db, bed.f.acmeId, (tx) =>
    tx
      .select({ after: auditEvents.after, actorId: auditEvents.actorUserId })
      .from(auditEvents)
      .where(and(eq(auditEvents.targetId, id), eq(auditEvents.action, action))),
  );

describe("progress set by whoever manages a post's team", () => {
  it("starts people where the author put them and moves them any way, with a record", async () => {
    const { admin, superAdmin } = bed.ids;
    const id = await createPost(bed, bed.as.manager, {
      teammates: [{ userId: admin, status: "in_progress" }, { userId: superAdmin }],
    });
    const made = (await getPost(bed, bed.as.manager, id)).json();
    expect(made.teammates.map((mate: { status: string }) => mate.status).sort()).toEqual([
      "in_progress",
      "todo",
    ]);

    const saved = await save(bed.as.manager, id, 1, [
      { userId: admin, status: "todo" },
      { userId: superAdmin, status: "done" },
    ]);
    expect(saved.statusCode, saved.body).toBe(200);
    const statuses = [
      { userId: admin, status: "todo" },
      { userId: superAdmin, status: "done" },
    ];
    for (const { userId, status } of statuses) {
      expect(saved.json().teammates).toContainEqual(
        expect.objectContaining({ id: userId, status }),
      );
    }
    const [event, ...more] = await auditOf(id, "content.team_status_set");
    expect(more).toEqual([]);
    expect(event!.actorId).toBe(bed.ids.manager);
    expect((event!.after as { statuses: object[] }).statuses).toEqual(
      expect.arrayContaining(statuses),
    );
    // Only the creation changed who is on the team.
    expect(await auditOf(id, "content.team_changed")).toHaveLength(1);
  });

  it("leaves a person's own change alone when the editor sent no status", async () => {
    const id = await createPost(bed, bed.as.manager, {
      publishNow: true,
      teammates: [{ userId: bed.ids.admin }],
    });
    expect((await setMine(bed.as.admin, id, "done")).statusCode).toBe(200);
    const saved = await save(bed.as.manager, id, 1, [
      { userId: bed.ids.admin, assignmentNote: "Check the logo" },
    ]);
    expect(saved.json().teammates[0]).toMatchObject({
      status: "done",
      assignmentNote: "Check the logo",
    });
    expect(await auditOf(id, "content.team_status_set")).toEqual([]);
  });

  it("ignores progress from an editor who may not manage the team", async () => {
    const id = await createPost(bed, bed.as.superAdmin, {
      teammates: [{ userId: bed.ids.admin }, { userId: bed.ids.manager }],
    });
    await bed.f.grant(bed.ids.admin, "content.view_all");
    await bed.f.grant(bed.ids.admin, "content.edit");
    const saved = await save(bed.as.admin, id, 1, [{ userId: bed.ids.manager, status: "done" }]);
    expect(saved.statusCode, saved.body).toBe(200);
    expect(saved.json().teammates).toHaveLength(2);
    expect(saved.json().teammates.every((mate: { status: string }) => mate.status === "todo")).toBe(
      true,
    );
  });

  it("refuses an unknown status", async () => {
    const id = await createPost(bed, bed.as.manager);
    const refused = await save(bed.as.manager, id, 1, [
      { userId: bed.ids.admin, status: "blocked" },
    ]);
    expect(refused.statusCode).toBe(400);
  });
});
