import { describe, expect, it } from "vitest";
import type { StaffRole } from "../support/project-fixtures";
import { phaseFixture } from "./phase-fixture";

const fixture = phaseFixture();

/** Someone new who may edit a phase because they added it, on a project they are a member of. */
async function author(role: StaffRole, name: string) {
  const { f, newProject, addPhase, base } = fixture();
  const person = await f.staff(role, name);
  const project = await newProject({ memberIds: [person.id] });
  const phase = await addPhase(person.cookie, { publishNow: false }, project);
  return { ...person, project, phase, url: `${base(project)}/${phase}` };
}
type Author = Awaited<ReturnType<typeof author>>;

const ask = async (cookie: string, { url }: Pick<Author, "url">) =>
  (await fixture().f.call(cookie, "POST", `${url}/approval`, { note: null })).statusCode;
const withdraw = async (cookie: string, { url }: Pick<Author, "url">) =>
  (await fixture().f.call(cookie, "DELETE", `${url}/approval`)).statusCode;
const can = async (cookie: string, url: string) =>
  (await fixture().f.call(cookie, "GET", url)).json().can;

describe("asking a client to approve a phase", () => {
  it("is off for an Admin who may edit it, sending and withdrawing alike", async () => {
    const admin = await author("admin", "Ada Admin");
    expect(await can(admin.cookie, admin.url)).toMatchObject({ edit: true, askApproval: false });
    expect(await can(admin.cookie, `/api/projects/${admin.project}`)).toMatchObject({
      addPhase: true,
      askNewPhaseApproval: false,
    });
    expect(await ask(admin.cookie, admin)).toBe(403);
    expect(await ask(fixture().director, admin)).toBe(201);
    expect(await withdraw(admin.cookie, admin)).toBe(403);
    expect(await withdraw(fixture().director, admin)).toBe(200);
  });

  it("opens to an Admin who was given it, on phases they may edit", async () => {
    const { f, manager, addPhase, base } = fixture();
    const admin = await author("admin", "Granted Admin");
    await f.grant(admin.id, "tasks.ask_approval");
    expect(await can(admin.cookie, `/api/projects/${admin.project}`)).toMatchObject({
      askNewPhaseApproval: true,
    });
    expect(await ask(admin.cookie, admin)).toBe(201);
    expect(await withdraw(admin.cookie, admin)).toBe(200);
    await f.grant(admin.id, "projects.view_all");
    const theirs = { url: `${base()}/${await addPhase(manager)}` };
    expect(await can(admin.cookie, theirs.url)).toMatchObject({ edit: false, askApproval: false });
    expect(await ask(admin.cookie, theirs)).toBe(403);
  });

  it("isn't opened by creating or managing the project", async () => {
    const { f, newProject, addPhase, base } = fixture();
    const manager = await f.staff("account_manager", "Managing without it");
    await f.grant(manager.id, "tasks.ask_approval", false);
    const project = await newProject({ managerId: manager.id });
    const phase = { url: `${base(project)}/${await addPhase(manager.cookie, {}, project)}` };
    expect(await can(manager.cookie, phase.url)).toMatchObject({ edit: true, askApproval: false });
    expect(await ask(manager.cookie, phase)).toBe(403);
  });

  it.each(["super_admin", "account_manager"] as const)(
    "is on for a %s by default",
    async (role) => {
      const person = await author(role, `Default ${role}`);
      expect(await ask(person.cookie, person)).toBe(201);
      expect(await withdraw(person.cookie, person)).toBe(200);
    },
  );
});
