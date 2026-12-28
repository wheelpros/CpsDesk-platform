import { describe, expect, it } from "vitest";
import { answerApproval } from "../support/answer-approval";
import { signInAs } from "../support/people";
import { phaseFixture } from "./phase-fixture";

const fixture = phaseFixture();

type Teammate = { inputs?: string[]; requireEstimate?: boolean };
const assigned = (inputs: string[], overrides: Record<string, unknown> = {}, mate: Teammate = {}) =>
  fixture().addPhase(fixture().manager, {
    description: "",
    link: null,
    publishNow: false,
    teammates: [{ userId: fixture().ids.admin, inputs, ...mate }],
    ...overrides,
  });
const saveMine = (id: string, part: Record<string, unknown>, cookie = fixture().admin) =>
  fixture().f.call(cookie, "PUT", `${fixture().base()}/${id}/my-part`, {
    status: "in_progress",
    workNote: null,
    ...part,
  });
const staffPhase = async (id: string) => (await fixture().getPhase(fixture().manager, id)).json();

describe("what each person on a phase fills in", () => {
  it("is set with the team and kept when an editor doesn't mention it", async () => {
    const { manager, ids, editPhase } = fixture();
    const id = await assigned(["link", "description"]);
    expect((await staffPhase(id)).teammates[0].inputs).toEqual(["description", "link"]);

    const kept = await editPhase(manager, id);
    expect(kept.json().teammates[0].inputs).toEqual(["description", "link"]);
    const changed = await editPhase(manager, id, {
      teammates: [{ userId: ids.admin, inputs: ["cover"] }],
    });
    expect(changed.json().teammates[0].inputs).toEqual(["cover"]);
  });
});

describe("saving one's own part of a phase", () => {
  it("saves the inputs, progress, estimate and note together, and completes the phase", async () => {
    const id = await assigned(["description", "link"], {}, { requireEstimate: true });
    const saved = await saveMine(id, {
      status: "done",
      estimateMinutes: 60,
      workNote: "Ready",
      description: { from: "", to: "<p>Plan</p><script>alert(1)</script>" },
      link: { from: null, to: "https://figma.example/plan" },
    });
    expect(saved.statusCode, saved.body).toBe(200);
    expect(saved.json()).toMatchObject({
      description: "<p>Plan</p>",
      link: "https://figma.example/plan",
      isComplete: true,
      version: 2,
      teammates: [{ status: "done", estimateMinutes: 60, workNote: "Ready" }],
    });
    const trail = await fixture().f.call(fixture().director, "GET", "/api/audit-events");
    const actions = trail.json().items.map((event: { action: string }) => event.action);
    expect(actions).toContain("phase.own_inputs_changed");
  });

  it("leaves everything else on the phase to its editors", async () => {
    const { admin, superAdmin, manager, getPhase, phaseBody, base, f } = fixture();
    const id = await assigned(["description"]);
    const link = { from: null, to: "https://elsewhere.example" };
    expect((await saveMine(id, { link })).statusCode).toBe(403);
    const whole = { ...phaseBody({ title: "Mine now" }), version: 1 };
    expect((await f.call(admin, "PATCH", `${base()}/${id}`, whole)).statusCode).toBe(403);
    expect((await getPhase(admin, id)).json().can).toMatchObject({
      edit: false,
      setOwnStatus: true,
    });
    expect((await saveMine(id, {}, manager)).statusCode).toBe(403);
    expect((await saveMine(id, {}, superAdmin)).statusCode).toBe(404);
  });

  it("needs every given input filled before Done", async () => {
    const id = await assigned(["description", "client"]);
    const description = { from: "", to: "<p>Plan</p>" };
    const early = await saveMine(id, { status: "done", description });
    expect(early.statusCode).toBe(422);
    expect(early.json().error).toMatchObject({ code: "inputs_missing" });
    expect((await staffPhase(id)).description).toBe("");
  });

  it("isn't lost to someone else's change of the same text", async () => {
    const id = await assigned(["description"], { description: "<p>One</p>" });
    const save = (from: string, to: string) => saveMine(id, { description: { from, to } });
    expect((await save("<p>One</p>", "<p>Two</p>")).statusCode).toBe(200);
    const late = await save("<p>One</p>", "<p>Three</p>");
    expect(late.statusCode).toBe(409);
    expect(late.json().error.code).toBe("input_changed");
  });
});

describe("when a teammate's inputs are open", () => {
  const description = { from: "", to: "<p>Late</p>" };

  it("stays so on a scheduled phase and ends once it is live, but never for progress and note", async () => {
    const scheduled = await assigned(["description"], {
      publishNow: true,
      date: fixture().inDays(3),
    });
    expect((await saveMine(scheduled, { description })).statusCode).toBe(200);

    const live = await assigned(["description"], { publishNow: true });
    expect((await staffPhase(live)).inputLock).toBe("published");
    const late = await saveMine(live, { description });
    expect(late.statusCode).toBe(409);
    expect(late.json().error.code).toBe("inputs_locked");
    expect((await saveMine(live, { status: "done", workNote: "All good" })).statusCode).toBe(200);
  });

  it("stops during the client's review, and starts again when changes are asked for", async () => {
    const { f, testApp, director, base } = fixture();
    const id = await assigned(["description"]);
    const url = `${base()}/${id}`;
    const asked = await f.call(director, "POST", `${url}/approval`, { note: null });
    expect(asked.statusCode, asked.body).toBe(201);
    expect((await saveMine(id, { description })).statusCode).toBe(409);

    const client = await signInAs(testApp.app, "client");
    const answer = await answerApproval(f, client, url, {
      answer: "changes_requested",
      comment: "Say it shorter",
    });
    expect(answer.statusCode, answer.body).toBeLessThan(300);
    expect((await saveMine(id, { description })).statusCode).toBe(200);
  });
});

describe("a draft phase", () => {
  it("is open to the people on it, in the list and on its page", async () => {
    const { admin, superAdmin, f, base, getPhase } = fixture();
    const id = await assigned(["description"]);
    const listed = async (cookie: string) =>
      (await f.call(cookie, "GET", `${base()}?pageSize=50`))
        .json()
        .items.find((row: { id: string }) => row.id === id);
    expect(await listed(admin)).toMatchObject({ canEdit: true });
    expect((await getPhase(admin, id)).statusCode).toBe(200);
    expect(await listed(superAdmin)).toBeUndefined();
    expect((await getPhase(superAdmin, id)).statusCode).toBe(404);
  });
});
