import { phaseSchema } from "@cpsdesk/contracts";
import { beforeAll, describe, expect, it } from "vitest";
import { newestNotice } from "../notifications/notices";
import { answerApproval } from "../support/answer-approval";
import { clientPerson } from "../support/client-person";
import { multipartFile } from "../support/multipart";
import { signInAs } from "../support/people";
import { hostOf, originOf } from "../support/test-app";
import { phaseFixture } from "./phase-fixture";

const fixture = phaseFixture();
const approved = { answer: "approved", comment: null };
const draft = { publishNow: false };
let owner: string;

beforeAll(async () => {
  owner = await signInAs(fixture().testApp.app, "client");
});

const approval = (id: string) => `${fixture().base()}/${id}/approval`;
const ask = (id: string, memberId: string | null = null, cookie = fixture().manager) =>
  fixture().f.call(cookie, "POST", approval(id), { note: "Thoughts?", memberId });
const answer = (cookie: string, id: string, body: object = approved) =>
  answerApproval(fixture().f, cookie, `${fixture().base()}/${id}`, body);
const member = () => clientPerson(fixture().f, fixture().testApp);

const upload = (id: string, kind: string) => {
  const { payload, contentType } = multipartFile("file", {
    name: "a.pdf",
    type: "application/pdf",
    content: Buffer.from("%PDF-1.7 a"),
  });
  return fixture().testApp.app.inject({
    method: "POST",
    url: `${fixture().base()}/${id}/files?kind=${kind}`,
    payload,
    headers: {
      host: hostOf("acme"),
      origin: originOf("acme"),
      cookie: fixture().manager,
      "content-type": contentType,
    },
  });
};

async function askedDraft(memberId: string | null = null) {
  const id = await fixture().addPhase(fixture().manager, draft);
  const asked = await ask(id, memberId);
  expect(asked.statusCode, asked.body).toBe(201);
  return { id, asked };
}

describe("asking a client to approve a phase", () => {
  it("shows them the draft, and only that one, until it is taken back", async () => {
    const { f, manager, base, addPhase, getPhase } = fixture();
    const other = await addPhase(manager, draft);
    const { id, asked } = await askedDraft();
    expect(asked.json()).toMatchObject({ approval: "pending", visibility: "draft" });
    expect((await ask(id)).statusCode).toBe(409);

    const seen = (await getPhase(owner, id)).json();
    expect(seen).toStrictEqual(phaseSchema.parse(seen));
    expect(seen).toMatchObject({ view: "client", approval: "pending", can: { answer: true } });
    expect(seen).not.toHaveProperty("teammates");
    expect((await getPhase(owner, other)).statusCode).toBe(404);
    const listed = JSON.stringify((await f.call(owner, "GET", base())).json());
    expect(listed).toContain(id);
    expect(listed).not.toContain(other);

    const back = await f.call(manager, "DELETE", approval(id));
    expect(back.json()).toMatchObject({ approval: null, rounds: [{ outcome: "withdrawn" }] });
    expect((await getPhase(owner, id)).statusCode).toBe(404);
    expect((await f.call(manager, "DELETE", approval(id))).statusCode).toBe(409);
  });

  it("takes one answer, tells the team, and never publishes", async () => {
    const { f, manager } = fixture();
    const { id } = await askedDraft();
    expect((await answer(owner, id, { answer: "changes_requested", comment: "" })).statusCode).toBe(
      400,
    );
    const changes = await answer(owner, id, { answer: "changes_requested", comment: "Shorter" });
    expect(changes.statusCode, changes.body).toBe(201);
    expect(changes.json()).toMatchObject({
      approval: "changes_requested",
      rounds: [{ outcome: "changes_requested", comment: "Shorter" }],
    });
    expect((await answer(owner, id)).statusCode).toBe(409);
    expect(await newestNotice({ f }, manager, "projects.phase_changes_requested")).toMatchObject({
      target: { id },
    });

    await ask(id);
    expect((await answer(owner, id)).json().approval).toBe("approved");
    expect((await fixture().getPhase(manager, id)).json().visibility).toBe("draft");
    expect(await newestNotice({ f }, manager, "projects.phase_approved")).toMatchObject({
      target: { id },
    });
  });

  it("is for those who may edit the phase, and answered only by the client", async () => {
    const { admin, ids, manager, addPhase } = fixture();
    const id = await addPhase(manager, { ...draft, teammates: [{ userId: ids.admin }] });
    expect([403, 404]).toContain((await ask(id, null, admin)).statusCode);
    await ask(id);
    expect((await answer(manager, id)).statusCode).toBe(403);
    expect((await ask(id, null, owner)).statusCode).toBe(403);
  });
});

describe("choosing who approves a phase", () => {
  it("tells only that person, and only they can answer", async () => {
    const { f, getPhase } = fixture();
    const chosen = await member();
    const { id, asked } = await askedDraft(chosen.id);
    expect(asked.json().waitingFor).toBe(chosen.name);
    const type = "projects.phase_awaiting_approval";
    expect(await newestNotice({ f }, chosen.cookie, type)).toMatchObject({ target: { id } });
    expect((await newestNotice({ f }, owner, type))?.target.id).not.toBe(id);

    expect((await getPhase(owner, id)).json()).toMatchObject({
      waitingFor: chosen.name,
      can: { answer: false },
    });
    expect((await answer(owner, id)).statusCode).toBe(403);
    expect((await answer(chosen.cookie, id)).json()).toMatchObject({
      approval: "approved",
      waitingFor: null,
      rounds: [{ answeredBy: chosen.name }],
    });
  });

  it("won't ask someone who isn't on the client's team", async () => {
    const { manager, addPhase, ids } = fixture();
    const id = await addPhase(manager, draft);
    expect((await ask(id, ids.admin)).statusCode).toBe(404);
  });

  it("passes to the owner, who is told, when that person leaves the team", async () => {
    const { f, director } = fixture();
    const leaver = await member();
    const { id } = await askedDraft(leaver.id);
    const url = `/api/clients/${f.northwind}/people/${leaver.id}`;
    expect((await f.call(director, "DELETE", url)).statusCode).toBe(204);
    expect(await newestNotice({ f }, owner, "projects.phase_awaiting_approval")).toMatchObject({
      target: { id },
    });
    expect((await answer(owner, id)).statusCode).toBe(201);
  });
});

describe("a phase changed after it was approved", () => {
  async function approvedDraft() {
    const { id } = await askedDraft();
    await answer(owner, id);
    return id;
  }

  it("counts as edited when the client's part changes, and leaves their view", async () => {
    const { manager, editPhase, getPhase } = fixture();
    const id = await approvedDraft();
    const sameWords = await editPhase(manager, id, { ...draft, notes: "Only for the team" });
    expect(sameWords.json().approval).toBe("approved");
    const edited = await editPhase(manager, id, { ...draft, title: "New title" });
    expect(edited.json().approval).toBe("edited");
    expect((await getPhase(owner, id)).statusCode).toBe(404);
  });

  it("counts as edited when a file they see is added, not a team one", async () => {
    const { manager, getPhase } = fixture();
    const id = await approvedDraft();
    expect((await upload(id, "team")).statusCode).toBe(201);
    expect((await getPhase(manager, id)).json().approval).toBe("approved");
    expect((await upload(id, "client")).statusCode).toBe(201);
    expect((await getPhase(manager, id)).json().approval).toBe("edited");
  });
});

describe("a phase changed while the client is being asked", () => {
  const revisionOf = async (id: string) =>
    (await fixture().getPhase(owner, id)).json().rounds[0].revision;

  it("stays open under a new revision when the words or a file they see change", async () => {
    const { manager, editPhase } = fixture();
    const { id } = await askedDraft();
    await editPhase(manager, id, { ...draft, notes: "Only for the team" });
    await upload(id, "team");
    expect(await revisionOf(id)).toBe(1);

    await editPhase(manager, id, { ...draft, title: "New title" });
    expect(await revisionOf(id)).toBe(2);
    await upload(id, "client");
    expect(await revisionOf(id)).toBe(3);
    expect((await answer(owner, id)).json().approval).toBe("approved");
  });
});
