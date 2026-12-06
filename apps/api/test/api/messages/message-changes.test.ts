import { describe, expect, it } from "vitest";
import { chatMessages, eq, sql, withTenant } from "@cpsdesk/db";
import { clientChatWithManager } from "./support/client-chat";

const chat = clientChatWithManager();
const { url, send, pageOf } = chat;

describe("editing and deleting", () => {
  it("is the sender's, while the message is young", async () => {
    const sent = (await send(chat.client, "Typo here")).json();
    const edit = (cookie: string) =>
      chat.call(cookie, "PATCH", url(`/messages/${sent.id}`), { body: "No typo" });
    expect((await edit(chat.manager)).statusCode).toBe(404);
    const edited = (await edit(chat.client)).json();
    expect(edited).toMatchObject({ body: "No typo" });
    expect(edited.editedAt).not.toBeNull();

    const reply = (await send(chat.manager, "Noted", { replyToId: sent.id })).json();
    const deleted = (await chat.call(chat.client, "DELETE", url(`/messages/${sent.id}`))).json();
    expect(deleted).toMatchObject({ body: "", deleted: true, changeableUntil: null });
    const replyNow = (await pageOf(chat.client)).find((m) => m.id === reply.id)!;
    expect(replyNow.replyTo).toMatchObject({ preview: "", deleted: true });
  });

  it("closes after five minutes", async () => {
    const sent = (await send(chat.client, "Too late")).json();
    await withTenant(chat.owner.db, chat.acmeId, (tx) =>
      tx
        .update(chatMessages)
        .set({ createdAt: sql`now() - interval '6 minutes'` })
        .where(eq(chatMessages.id, sent.id)),
    );
    const edit = await chat.call(chat.client, "PATCH", url(`/messages/${sent.id}`), {
      body: "Changed",
    });
    expect(edit.statusCode).toBe(409);
    expect((await chat.call(chat.client, "DELETE", url(`/messages/${sent.id}`))).statusCode).toBe(
      409,
    );
  });
});
