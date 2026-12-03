import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  and,
  auditEvents,
  eq,
  phaseAssignmentEvents,
  projectPhases,
  storedFiles,
  users,
  withTenant,
} from "@cpsdesk/db";
import type { MemoryObjectStore } from "../support/memory-object-store";
import { signInAs } from "../support/people";
import { projectBody, projectFixtures, type ProjectFixtures } from "../support/project-fixtures";
import { signIn, startTestApp, type TestApp } from "../support/test-app";

let testApp: TestApp;
let f: ProjectFixtures;
let director: string;
let manager: string;
let superAdmin: string;
let admin: string;
let ids: Record<"manager" | "superAdmin" | "admin", string>;
let projectId: string;

const today = new Date().toISOString().slice(0, 10);
const inDays = (days: number) =>
  new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

beforeAll(async () => {
  testApp = await startTestApp();
  f = await projectFixtures(testApp);
  director = await signIn(testApp.app, "acme");
  manager = await signInAs(testApp.app, "account_manager");
  superAdmin = await signInAs(testApp.app, "super_admin");
  admin = await signInAs(testApp.app, "admin");
  const people = await withTenant(f.owner.db, f.acmeId, (tx) => tx.select().from(users));
  const idOf = (email: string) => people.find((u) => u.email === email)!.id;
  ids = {
    manager: idOf("account-manager@acme.test"),
    superAdmin: idOf("super-admin@acme.test"),
    admin: idOf("admin@acme.test"),
  };
  projectId = await newProject();
}, 120_000);

afterAll(async () => {
  await f?.close();
  await testApp?.close();
});

async function newProject(overrides: Record<string, unknown> = {}) {
  const res = await f.call(director, "POST", "/api/projects", projectBody(f.northwind, overrides));
  return res.json().id as string;
}

const phaseBody = (overrides: Record<string, unknown> = {}) => ({
  title: "Homepage design",
  link: "https://figma.example/file",
  description: "<p>Hero, <strong>nav</strong> and footer.</p>",
  date: null,
  time: null,
  dueDate: null,
  priority: "medium",
  notes: "## Steps\n\n- Sketch",
  publishNow: true,
  teammates: [],
  ...overrides,
});

const base = (project = projectId) => `/api/projects/${project}/phases`;

async function addPhase(
  cookie: string,
  overrides: Record<string, unknown> = {},
  project = projectId,
) {
  const res = await f.call(cookie, "POST", base(project), phaseBody(overrides));
  if (res.statusCode !== 201) throw new Error(`phase failed: ${res.statusCode} ${res.body}`);
  return res.json().id as string;
}

const getPhase = (cookie: string, id: string, project = projectId) =>
  f.call(cookie, "GET", `${base(project)}/${id}`);

async function editPhase(cookie: string, id: string, overrides: Record<string, unknown> = {}) {
  const current = (await getPhase(director, id)).json();
  return f.call(cookie, "PATCH", `${base()}/${id}`, {
    ...phaseBody({
      title: current.title,
      teammates: current.teammates.map((t: { id: string }) => ({ userId: t.id })),
    }),
    version: current.version,
    ...overrides,
  });
}

describe("adding a phase", () => {
  it("publishes it with its teammates, each starting at to-do with no note", async () => {
    const id = await addPhase(manager, {
      teammates: [{ userId: ids.superAdmin, workNote: "Not the editor's to write" }],
    });
    expect((await getPhase(manager, id)).json()).toMatchObject({
      view: "staff",
      title: "Homepage design",
      clientName: "Northwind Trading",
      visibility: "published",
      isComplete: false,
      teammates: [
        {
          id: ids.superAdmin,
          name: "Omar Super Admin",
          workNote: null,
          status: "todo",
        },
      ],
      can: { edit: true, delete: true, setOwnStatus: false, editNotes: true },
    });
  });

  it("is for tasks.write or a project member", async () => {
    expect((await f.call(admin, "POST", base(), phaseBody())).statusCode).toBe(403);
    const memberOnly = await newProject({ memberIds: [ids.admin] });
    expect((await f.call(admin, "POST", base(memberOnly), phaseBody())).statusCode).toBe(201);
  });

  it("returns the first phase when a retry sends the same key (D-06)", async () => {
    const idempotencyKey = crypto.randomUUID();
    const first = await addPhase(manager, { idempotencyKey, title: "Retried" });
    expect(await addPhase(manager, { idempotencyKey, title: "Retried" })).toBe(first);
  });

  it("keeps only safe markup and web links (U-03, U-05)", async () => {
    const id = await addPhase(manager, {
      description:
        '<p onmouseover="steal()">Hi<script>alert(1)</script> <a href="java\tscript:alert(1)">x</a></p>',
    });
    expect((await getPhase(manager, id)).json().description).toBe("<p>Hi x</p>");
    const badLink = await f.call(
      manager,
      "POST",
      base(),
      phaseBody({ link: "javascript:alert(1)" }),
    );
    expect(badLink.statusCode).toBe(400);
    const tooLong = await f.call(
      manager,
      "POST",
      base(),
      phaseBody({ description: `<p>${"a".repeat(2001)}</p>` }),
    );
    expect(tooLong.statusCode).toBe(400);
    const fits = await f.call(
      manager,
      "POST",
      base(),
      phaseBody({ description: `<p><b>${"a".repeat(2000)}</b></p>` }),
    );
    expect(fits.statusCode).toBe(201);
  });
});

describe("teammates (W-02)", () => {
  it("come only from the project's people", async () => {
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

  it("are recorded as new only once (W-16)", async () => {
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

describe("each person's own note", () => {
  it("is written by that person only, and an editor's save keeps it", async () => {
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
    const res = await f.call(superAdmin, "PUT", `${base()}/${crypto.randomUUID()}/my-note`, {
      workNote: "x",
    });
    expect(res.statusCode).toBe(404);
  });
});

describe("each person's own status", () => {
  it("is set by that person only, and completes the phase when everyone active is done", async () => {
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

describe("drafts (W-13, R-04)", () => {
  it("show to their author, tasks.see_drafts and the acting manager only, in the list and by id", async () => {
    const project = await newProject({ managerId: ids.manager });
    const draft = await addPhase(superAdmin, { publishNow: false, title: "Omar's draft" }, project);
    const listed = async (cookie: string) =>
      (await f.call(cookie, "GET", base(project))).json().items.map((p: { id: string }) => p.id);

    expect((await getPhase(superAdmin, draft, project)).json().visibility).toBe("draft");
    expect((await getPhase(manager, draft, project)).statusCode).toBe(200);
    expect((await getPhase(admin, draft, project)).statusCode).toBe(404);
    expect(await listed(admin)).not.toContain(draft);
    expect(await listed(superAdmin)).toContain(draft);

    // A manager without tasks.see_drafts still sees drafts while they manage the project.
    await f.grant(ids.manager, "tasks.see_drafts", false);
    expect((await getPhase(manager, draft, project)).statusCode).toBe(200);
    await f.grant(ids.manager, "projects.be_manager", false);
    expect((await f.call(manager, "GET", base(project))).statusCode).toBe(200);
    expect((await getPhase(manager, draft, project)).statusCode).toBe(404);
    await f.grant(ids.manager, "projects.be_manager", true);
    await f.grant(ids.manager, "tasks.see_drafts", true);
  });

  it("are what a phase is with neither a date nor Publish immediately", async () => {
    const draft = await addPhase(manager, { publishNow: false });
    const dated = await addPhase(manager, { publishNow: false, date: inDays(10) });
    const past = await addPhase(manager, { publishNow: false, date: today });
    expect((await getPhase(manager, draft)).json().visibility).toBe("draft");
    expect((await getPhase(manager, dated)).json().visibility).toBe("scheduled");
    expect((await getPhase(manager, past)).json().visibility).toBe("published");
  });
});

describe("editing and deleting a phase", () => {
  it("is for its author or tasks.edit_any", async () => {
    const id = await addPhase(superAdmin);
    expect((await editPhase(admin, id, { title: "Nope" })).statusCode).toBe(403);
    expect((await editPhase(superAdmin, id, { title: "Author" })).statusCode).toBe(200);
    expect((await editPhase(manager, id, { title: "Edit any" })).statusCode).toBe(200);
    const del = (cookie: string) =>
      f.call(cookie, "DELETE", `${base()}/${id}`, { confirm: "DELETE" });
    expect((await del(admin)).statusCode).toBe(403);
    expect((await del(superAdmin)).statusCode).toBe(204);
    expect((await getPhase(director, id)).statusCode).toBe(404);
  });

  it("refuses a stale version with a 409 (D-05)", async () => {
    const id = await addPhase(manager);
    const stale = (await getPhase(manager, id)).json().version;
    await editPhase(manager, id, { title: "Newer" });
    const res = await editPhase(manager, id, { title: "Older", publishNow: false, version: stale });
    expect(res.statusCode).toBe(409);
    expect(res.json().error.message).toBe(
      "Someone else changed this phase. Reload to see their changes.",
    );
    expect((await getPhase(manager, id)).json()).toMatchObject({
      title: "Newer",
      visibility: "published",
    });
  });

  it("tells the client once, however often it is unpublished and published again", async () => {
    const id = await addPhase(manager, { publishNow: false });
    await editPhase(manager, id, { publishNow: true });
    await editPhase(manager, id, { publishNow: false });
    await editPhase(manager, id, { publishNow: true });
    const notices = await withTenant(f.owner.db, f.acmeId, (tx) =>
      tx
        .select()
        .from(auditEvents)
        .where(and(eq(auditEvents.action, "phase.client_notified"), eq(auditEvents.targetId, id))),
    );
    expect(notices).toHaveLength(1);
  });

  it("erases its stored files once the rows are gone (D-03)", async () => {
    const id = await addPhase(manager);
    const store = testApp.store as MemoryObjectStore;
    const key = `agencies/${f.acmeId}/phases/${id}/brief`;
    await store.put(key, Buffer.from("%PDF-"), "application/pdf");
    await withTenant(f.owner.db, f.acmeId, (tx) =>
      tx.insert(storedFiles).values({
        agencyId: f.acmeId,
        projectId,
        phaseId: id,
        purpose: "phase_team",
        name: "brief.pdf",
        contentType: "application/pdf",
        sizeBytes: 5,
        sha256: "0".repeat(64),
        storageKey: key,
      }),
    );
    expect(
      (await f.call(manager, "DELETE", `${base()}/${id}`, { confirm: "DELETE" })).statusCode,
    ).toBe(204);
    expect(store.objects.has(key)).toBe(false);
    const left = await withTenant(f.owner.db, f.acmeId, (tx) =>
      tx.select().from(projectPhases).where(eq(projectPhases.id, id)),
    );
    expect(left).toEqual([]);
  });
});

describe("the phases list and calendar", () => {
  it("pages, filters by day, places each phase and fills the month", async () => {
    const project = await newProject({ title: "Calendar" });
    const a = await addPhase(manager, { date: "2026-03-02", title: "A" }, project);
    const b = await addPhase(manager, { date: "2026-03-20", title: "B" }, project);
    const c = await addPhase(manager, { date: "2026-04-01", title: "C" }, project);
    await addPhase(manager, { title: "Undated" }, project);

    const page = (await f.call(manager, "GET", `${base(project)}?month=2026-03`)).json();
    expect(page.items.map((p: { title: string }) => p.title)).toEqual(["A", "B", "C", "Undated"]);
    expect(page.calendar.map((p: { id: string }) => p.id)).toEqual([a, b]);
    const day = (await f.call(manager, "GET", `${base(project)}?day=2026-03-20`)).json();
    expect(day.items.map((p: { id: string }) => p.id)).toEqual([b]);

    expect((await getPhase(manager, b, project)).json().position).toEqual({
      index: 2,
      total: 4,
      previousId: a,
      nextId: c,
    });
  });

  it("answers the same 404 for another project's phase or a malformed id", async () => {
    const other = await newProject();
    const id = await addPhase(manager, {}, other);
    expect((await getPhase(manager, id)).statusCode).toBe(404);
    expect((await getPhase(manager, "nope")).statusCode).toBe(404);
  });
});
