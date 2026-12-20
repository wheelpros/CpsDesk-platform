import { describe, expect, it } from "vitest";
import { eq, sql } from "drizzle-orm";
import { withTenant } from "../src/client";
import { chatMessages, chats, clientAccounts, users } from "../src/schema";
import { postgresError } from "./support/postgres-error";
import { seededDatabase } from "./support/seeded-database";

const db = seededDatabase();

async function staffIds(agencyId: string) {
  const rows = await withTenant(db.owner.db, agencyId, (tx) =>
    tx.select({ id: users.id }).from(users).where(eq(users.kind, "staff")),
  );
  return rows.map((r) => r.id).sort();
}

async function clientChat(agencyId: string) {
  return withTenant(db.owner.db, agencyId, async (tx) => {
    const [account] = await tx.select().from(clientAccounts);
    const [staff] = await tx.select().from(users).where(eq(users.kind, "staff"));
    const [chat] = await tx
      .insert(chats)
      .values({
        agencyId,
        kind: "client",
        staffUserId: staff!.id,
        clientAccountId: account!.id,
        clientUserId: account!.ownerUserId,
      })
      .onConflictDoUpdate({
        target: [chats.agencyId, chats.clientAccountId, chats.clientUserId, chats.staffUserId],
        targetWhere: sql`kind = 'client' and client_user_id is not null`,
        set: { lastSeq: sql`${chats.lastSeq}` },
      })
      .returning();
    return { chat: chat!, sender: staff! };
  });
}

function message(
  agencyId: string,
  values: Partial<typeof chatMessages.$inferInsert> &
    Pick<typeof chatMessages.$inferInsert, "chatId" | "seq" | "senderUserId">,
) {
  return withTenant(db.owner.db, agencyId, (tx) =>
    tx
      .insert(chatMessages)
      .values({ agencyId, senderName: "Sara", body: "Hello", ...values })
      .returning(),
  );
}

describe("chats", () => {
  it("put the lower staff id on side A, once per pair", async () => {
    const [low, high] = await staffIds(db.acme);
    const insert = (staffUserId: string, peerUserId: string) =>
      withTenant(db.owner.db, db.acme, (tx) =>
        tx.insert(chats).values({ agencyId: db.acme, kind: "staff", staffUserId, peerUserId }),
      );
    expect(await postgresError(insert(high!, low!))).toMatch(/chats_sides_check/);
    await insert(low!, high!);
    expect(await postgresError(insert(low!, high!))).toMatch(/chats_staff_pair_key/);
  });

  it("with a client name the company, not a second staff member", async () => {
    const [staffUserId, peerUserId] = await staffIds(db.acme);
    const [account] = await withTenant(db.owner.db, db.acme, (tx) =>
      tx.select().from(clientAccounts),
    );
    const write = withTenant(db.owner.db, db.acme, (tx) =>
      tx.insert(chats).values({
        agencyId: db.acme,
        kind: "client",
        staffUserId: staffUserId!,
        peerUserId,
        clientAccountId: account!.id,
        clientUserId: account!.ownerUserId,
      }),
    );
    expect(await postgresError(write)).toMatch(/chats_sides_check/);
  });

  it("can't reach another agency's client", async () => {
    const [staffUserId] = await staffIds(db.acme);
    const [betaAccount] = await withTenant(db.owner.db, db.beta, (tx) =>
      tx.select().from(clientAccounts),
    );
    const write = withTenant(db.owner.db, db.acme, (tx) =>
      tx.insert(chats).values({
        agencyId: db.acme,
        kind: "client",
        staffUserId: staffUserId!,
        clientAccountId: betaAccount!.id,
        clientUserId: betaAccount!.ownerUserId,
      }),
    );
    expect(await postgresError(write)).toMatch(/chats_client_fk/);
  });

  it("keeps each member’s private pair and detaches removed members without losing history", async () => {
    const [staffUserId] = await staffIds(db.acme);
    const [mate] = await withTenant(db.app.db, db.acme, (tx) =>
      tx.select().from(users).where(eq(users.email, "teammate@acme.test")),
    );
    const accounts = await withTenant(db.app.db, db.acme, (tx) => tx.select().from(clientAccounts));
    const account = accounts.find((a) => a.id === mate!.clientAccountId)!;
    const [foreign] = await withTenant(db.app.db, db.beta, (tx) =>
      tx.select().from(clientAccounts),
    );
    const insert = (clientUserId: string | null) =>
      withTenant(db.app.db, db.acme, (tx) =>
        tx
          .insert(chats)
          .values({
            agencyId: db.acme,
            kind: "client",
            staffUserId: staffUserId!,
            clientAccountId: account.id,
            clientUserId,
          })
          .returning(),
      );
    await insert(account.ownerUserId);
    const [chat] = await insert(mate!.id);
    expect(await postgresError(insert(mate!.id))).toMatch(/chats_client_key/);
    expect(await postgresError(insert(null))).toMatch(/chats_member_required/);
    for (const invalid of [
      accounts.find((a) => a.id !== account.id)!.ownerUserId,
      foreign!.ownerUserId,
    ]) {
      expect(await postgresError(insert(invalid))).toMatch(/chats_client_member_fk/);
    }
    const moveTo = (clientUserId: string | null) =>
      withTenant(db.app.db, db.acme, (tx) =>
        tx.update(chats).set({ clientUserId }).where(eq(chats.id, chat!.id)),
      );
    expect(await postgresError(moveTo(null))).toMatch(/chats_member_required/);
    expect(await postgresError(moveTo(account.ownerUserId))).toMatch(/chats_member_required/);
    await message(db.acme, { chatId: chat!.id, seq: 1, senderUserId: mate!.id });
    await withTenant(db.app.db, db.acme, async (tx) => {
      await tx.delete(users).where(eq(users.id, mate!.id));
      const [saved] = await tx.select().from(chats).where(eq(chats.id, chat!.id));
      expect(saved?.clientUserId).toBeNull();
      expect(
        await tx.select().from(chatMessages).where(eq(chatMessages.chatId, chat!.id)),
      ).toHaveLength(1);
    });
    expect(await postgresError(moveTo(account.ownerUserId))).toMatch(/chats_member_required/);
  });

  it("keep read marks within the messages sent", async () => {
    const { chat } = await clientChat(db.acme);
    const write = withTenant(db.owner.db, db.acme, (tx) =>
      tx
        .update(chats)
        .set({ bReadSeq: chat.lastSeq + 1 })
        .where(eq(chats.id, chat.id)),
    );
    expect(await postgresError(write)).toMatch(/chats_marks_check/);
  });
});

describe("chat messages", () => {
  it("are numbered once per chat and aren't blank", async () => {
    const { chat, sender } = await clientChat(db.acme);
    const base = { chatId: chat.id, senderUserId: sender.id };
    await message(db.acme, { ...base, seq: 1 });
    expect(await postgresError(message(db.acme, { ...base, seq: 1 }))).toMatch(
      /chat_messages_seq_key/,
    );
    expect(await postgresError(message(db.acme, { ...base, seq: 2, body: "  " }))).toMatch(
      /chat_messages_body_length/,
    );
    expect(
      await postgresError(message(db.acme, { ...base, seq: 2, body: "x".repeat(2001) })),
    ).toMatch(/chat_messages_body_length/);
  });

  it("land once for a retried send", async () => {
    const { chat, sender } = await clientChat(db.acme);
    const clientRef = crypto.randomUUID();
    const base = { chatId: chat.id, senderUserId: sender.id, clientRef };
    await message(db.acme, { ...base, seq: 10 });
    expect(await postgresError(message(db.acme, { ...base, seq: 11 }))).toMatch(
      /chat_messages_client_ref_key/,
    );
  });

  it("link to a portal item by type and id together", async () => {
    const { chat, sender } = await clientChat(db.acme);
    const write = message(db.acme, {
      chatId: chat.id,
      senderUserId: sender.id,
      seq: 20,
      linkType: "project",
    });
    expect(await postgresError(write)).toMatch(/chat_messages_link_check/);
  });

  it("keep a reply when the quoted message goes", async () => {
    const { chat, sender } = await clientChat(db.acme);
    const base = { chatId: chat.id, senderUserId: sender.id };
    const [quoted] = await message(db.acme, { ...base, seq: 30 });
    const [reply] = await message(db.acme, { ...base, seq: 31, replyToId: quoted!.id });
    const after = await withTenant(db.owner.db, db.acme, async (tx) => {
      await tx.delete(chatMessages).where(eq(chatMessages.id, quoted!.id));
      return tx.select().from(chatMessages).where(eq(chatMessages.id, reply!.id));
    });
    expect(after[0]!.replyToId).toBeNull();
  });
});
