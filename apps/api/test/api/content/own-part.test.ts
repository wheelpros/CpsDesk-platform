import { describe, expect, it } from "vitest";
import { answerApproval } from "../support/answer-approval";
import { contentTestbed, createPost, getPost, listIds, postBody } from "./content-testbed";

const bed = contentTestbed();

type Teammate = { inputs?: string[]; requireEstimate?: boolean };
const assigned = (inputs: string[], overrides: Record<string, unknown> = {}, mate: Teammate = {}) =>
  createPost(bed, bed.as.manager, {
    caption: "",
    link: null,
    teammates: [{ userId: bed.ids.admin, inputs, ...mate }],
    ...overrides,
  });
const saveMine = (id: string, part: Record<string, unknown>, cookie = bed.as.admin) =>
  bed.f.call(cookie, "PUT", `/api/content/${id}/my-part`, {
    status: "in_progress",
    workNote: null,
    ...part,
  });
const staffPost = async (id: string) => (await getPost(bed, bed.as.manager, id)).json();

describe("what each person on a post fills in", () => {
  it("is set with the team and kept when an editor doesn't mention it", async () => {
    const id = await assigned(["link", "caption"]);
    const made = await staffPost(id);
    expect(made.teammates[0].inputs).toEqual(["caption", "link"]);
    expect(made.inputLock).toBeNull();

    const save = async (mate: Teammate) => {
      const { version } = await staffPost(id);
      const teammates = [{ userId: bed.ids.admin, ...mate }];
      const body = { ...postBody(bed, { teammates }), version };
      return (await bed.f.call(bed.as.manager, "PATCH", `/api/content/${id}`, body)).json();
    };
    expect((await save({})).teammates[0].inputs).toEqual(["caption", "link"]);
    expect((await save({ inputs: ["team"] })).teammates[0].inputs).toEqual(["team"]);
    expect((await save({ inputs: [] })).teammates[0].inputs).toEqual([]);
  });

  it("refuses an input posts don't have", async () => {
    const teammates = [{ userId: bed.ids.admin, inputs: ["cover"] }];
    const body = postBody(bed, { teammates });
    expect((await bed.f.call(bed.as.manager, "POST", "/api/content", body)).statusCode).toBe(400);
  });
});

describe("saving one's own part of a post", () => {
  it("saves the inputs, progress, estimate and note together, cleaned and audited", async () => {
    const id = await assigned(["caption", "link"], {}, { requireEstimate: true });
    const saved = await saveMine(id, {
      caption: { from: "", to: "<p>New <strong>menu</strong></p><script>alert(1)</script>" },
      link: { from: null, to: "https://northwind.example/new" },
      estimateMinutes: 90,
      workNote: "First draft",
    });
    expect(saved.statusCode, saved.body).toBe(200);
    expect(saved.json()).toMatchObject({
      caption: "<p>New <strong>menu</strong></p>",
      link: "https://northwind.example/new",
      version: 2,
      teammates: [{ status: "in_progress", estimateMinutes: 90, workNote: "First draft" }],
    });
    const trail = await bed.f.call(bed.as.director, "GET", "/api/audit-events");
    const actions = trail.json().items.map((event: { action: string }) => event.action);
    expect(actions).toContain("content.own_inputs_changed");
  });

  it("leaves everything else on the post to its editors", async () => {
    const id = await assigned(["caption"]);
    const other = await saveMine(id, { link: { from: null, to: "https://elsewhere.example" } });
    expect(other.statusCode).toBe(403);
    expect((await staffPost(id)).link).toBeNull();

    const whole = { ...postBody(bed, { title: "Mine now" }), version: 1 };
    expect((await bed.f.call(bed.as.admin, "PATCH", `/api/content/${id}`, whole)).statusCode).toBe(
      403,
    );
    expect((await getPost(bed, bed.as.admin, id)).json().can).toMatchObject({
      edit: false,
      setOwnStatus: true,
    });
  });

  it("belongs to the people on the post", async () => {
    const id = await assigned(["caption"], { publishNow: true });
    expect((await saveMine(id, {}, bed.as.manager)).statusCode).toBe(403);
    expect((await saveMine(id, {}, bed.as.superAdmin)).statusCode).toBe(404);
    expect((await saveMine(id, {}, bed.as.client)).statusCode).toBe(403);
  });

  it("isn't lost to someone else's change of the same text, nor stopped by any other change", async () => {
    const id = await assigned(["caption"], { caption: "<p>One</p>" });
    const edit = (overrides: object, version: number) =>
      bed.f.call(bed.as.manager, "PATCH", `/api/content/${id}`, {
        ...postBody(bed, {
          caption: "<p>One</p>",
          link: null,
          teammates: [{ userId: bed.ids.admin }],
        }),
        ...overrides,
        version,
      });
    expect((await edit({ title: "Renamed" }, 1)).statusCode).toBe(200);
    const mine = await saveMine(id, { caption: { from: "<p>One</p>", to: "<p>Two</p>" } });
    expect(mine.statusCode, mine.body).toBe(200);
    expect(mine.json()).toMatchObject({ title: "Renamed", caption: "<p>Two</p>" });

    const late = await saveMine(id, { caption: { from: "<p>One</p>", to: "<p>Three</p>" } });
    expect(late.statusCode).toBe(409);
    expect(late.json().error.code).toBe("input_changed");
    expect((await edit({ title: "Over it" }, 2)).statusCode).toBe(409);
  });

  it("needs every given input filled before Done, and a required estimate once started", async () => {
    const id = await assigned(["caption", "link"], {}, { requireEstimate: true });
    expect((await saveMine(id, {})).statusCode).toBe(422);
    const caption = { from: "", to: "<p>Ready</p>" };
    const early = await saveMine(id, { status: "done", estimateMinutes: 30, caption });
    expect(early.statusCode).toBe(422);
    expect(early.json().error).toMatchObject({ code: "inputs_missing" });
    expect(early.json().error.message).toContain("link");
    expect((await staffPost(id)).caption).toBe("");

    const link = { from: null, to: "https://northwind.example" };
    const done = await saveMine(id, { status: "done", estimateMinutes: 30, caption, link });
    expect(done.statusCode, done.body).toBe(200);
    expect(done.json().teammates[0]).toMatchObject({ status: "done", estimateMinutes: 30 });
  });
});

describe("when a teammate's inputs are open", () => {
  const caption = { from: "", to: "<p>Late</p>" };

  it("closes them once the post is out, but never their progress and note", async () => {
    const id = await assigned(["caption"], { publishNow: true });
    expect((await staffPost(id)).inputLock).toBe("published");
    const late = await saveMine(id, { caption });
    expect(late.statusCode).toBe(409);
    expect(late.json().error.code).toBe("inputs_locked");
    const note = await saveMine(id, { status: "done", workNote: "All good" });
    expect(note.json().teammates[0]).toMatchObject({ status: "done", workNote: "All good" });
  });

  it("closes them while the client reviews, and opens them when changes are asked for", async () => {
    const id = await assigned(["caption"]);
    const approval = `/api/content/${id}/approval`;
    const asked = await bed.f.call(bed.as.manager, "POST", approval, { note: null });
    expect(asked.statusCode, asked.body).toBe(201);
    expect((await saveMine(id, { caption })).statusCode).toBe(409);

    const answer = await answerApproval(bed.f, bed.as.client, `/api/content/${id}`, {
      answer: "changes_requested",
      comment: "Say it shorter",
    });
    expect(answer.statusCode, answer.body).toBeLessThan(300);
    expect((await staffPost(id)).inputLock).toBeNull();
    expect((await saveMine(id, { caption })).statusCode).toBe(200);
  });
});

describe("a draft", () => {
  it("is open to the people on it, and to nobody else without content.view_all", async () => {
    const id = await assigned(["caption"]);
    expect(await listIds(bed, bed.as.admin)).toContain(id);
    expect((await getPost(bed, bed.as.admin, id)).statusCode).toBe(200);
    expect((await getPost(bed, bed.as.superAdmin, id)).statusCode).toBe(404);
    expect((await getPost(bed, bed.as.client, id)).statusCode).toBe(404);
  });
});
