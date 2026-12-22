import { postSchema } from "@cpsdesk/contracts";
import { contentApprovalRounds, eq, withTenant } from "@cpsdesk/db";
import { describe, expect, it } from "vitest";
import { newestNotice } from "../notifications/notices";
import { clientPerson } from "../support/client-person";
import { contentTestbed, createPost, getPost } from "./content-testbed";

const bed = contentTestbed();
const member = (options?: { joined: boolean }) => clientPerson(bed.f, bed.testApp, options);
const approved = { answer: "approved", comment: null };

async function askedOf(memberId: string | null) {
  const id = await createPost(bed, bed.as.manager);
  const url = `/api/content/${id}/approval`;
  const asked = await bed.f.call(bed.as.manager, "POST", url, { note: null, memberId });
  return { id, asked, answer: `${url}/answer` };
}

const toAnswer = async (cookie: string): Promise<string[]> => {
  const page = await bed.f.call(cookie, "GET", "/api/content?toAnswer=true");
  return page.json().items.map((post: { id: string }) => post.id);
};

describe("choosing who approves a post", () => {
  it("tells only that person, and only they can answer", async () => {
    const chosen = await member();
    const { id, asked, answer } = await askedOf(chosen.id);
    expect(asked.statusCode, asked.body).toBe(201);
    expect(asked.json().waitingFor).toBe(chosen.name);
    const type = "content.awaiting_approval";
    expect(await newestNotice(bed, chosen.cookie, type)).toMatchObject({ target: { id } });
    expect((await newestNotice(bed, bed.as.client, type))?.target.id).not.toBe(id);

    const owners = (await getPost(bed, bed.as.client, id)).json();
    expect(owners).toStrictEqual(postSchema.parse(owners));
    expect(owners).toMatchObject({ waitingFor: chosen.name, can: { answer: false } });
    expect(await toAnswer(bed.as.client)).not.toContain(id);
    expect(await toAnswer(chosen.cookie)).toContain(id);

    expect((await bed.f.call(bed.as.client, "POST", answer, approved)).statusCode).toBe(403);
    const answered = await bed.f.call(chosen.cookie, "POST", answer, approved);
    expect(answered.json()).toMatchObject({
      approval: "approved",
      waitingFor: null,
      rounds: [{ answeredBy: chosen.name }],
    });
  });

  it("asks the owner when nobody is chosen", async () => {
    const other = await member();
    const { id, answer } = await askedOf(null);
    expect((await getPost(bed, other.cookie, id)).json().can.answer).toBe(false);
    expect((await bed.f.call(bed.as.client, "POST", answer, approved)).statusCode).toBe(201);
  });

  it("won't ask someone who isn't on the client's team, or hasn't joined", async () => {
    const invited = await member({ joined: false });
    for (const id of [invited.id, bed.ids.admin, crypto.randomUUID()]) {
      expect((await askedOf(id)).asked.statusCode).toBe(404);
    }
  });

  it("passes to the owner, who is told, when that person leaves the team", async () => {
    const leaver = await member();
    const { id, answer } = await askedOf(leaver.id);
    const url = `/api/clients/${bed.f.northwind}/people/${leaver.id}`;
    expect((await bed.f.call(bed.as.director, "DELETE", url)).statusCode).toBe(204);
    expect(await newestNotice(bed, bed.as.client, "content.awaiting_approval")).toMatchObject({
      target: { id },
    });
    expect((await bed.f.call(bed.as.client, "POST", answer, approved)).statusCode).toBe(201);
  });

  it("lets anyone at the client answer an ask from before people were chosen", async () => {
    const other = await member();
    const { id, answer } = await askedOf(null);
    await withTenant(bed.f.owner.db, bed.f.acmeId, (tx) =>
      tx
        .update(contentApprovalRounds)
        .set({ askedUserId: null })
        .where(eq(contentApprovalRounds.postId, id)),
    );
    expect((await bed.f.call(other.cookie, "POST", answer, approved)).statusCode).toBe(201);
  });

  it("lists a client's people for staff on their team without the Clients page, never for clients", async () => {
    const url = `/api/clients/${bed.f.northwind}/members`;
    expect((await bed.f.call(bed.as.client, "GET", url)).statusCode).toBe(404);
    await bed.f.call(bed.as.director, "POST", `/api/clients/${bed.f.northwind}/staff`, {
      userId: bed.ids.admin,
    });
    const list = await bed.f.call(bed.as.admin, "GET", url);
    expect(list.statusCode, list.body).toBe(200);
    expect(list.json()[0].isOwner).toBe(true);
  });
});
