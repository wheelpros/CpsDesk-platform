import { randomUUID } from "node:crypto";
import { showcaseCopy } from "@cpsdesk/db";
import type { Visitor } from "../showcase-api";
import { ownerEmailOf, staffEmail, type ShowcaseContext } from "../showcase-context";

const { companies, messages: m } = showcaseCopy;

/** One chat: who opens it, with whom, then the lines in order, each by one side. */
interface Conversation {
  opener: string;
  peer: string;
  lines: { from: "opener" | "peer"; body: string }[];
}

const conversations = (): Conversation[] => [
  {
    opener: ownerEmailOf(companies.oasis.ar),
    peer: staffEmail("account_manager"),
    lines: [
      { from: "opener", body: m.oasis1.ar },
      { from: "peer", body: m.oasis2.ar },
      { from: "opener", body: m.oasis3.ar },
      { from: "peer", body: m.oasis4.ar },
    ],
  },
  {
    opener: ownerEmailOf(companies.lumen.ar),
    peer: staffEmail("account_manager"),
    lines: [
      { from: "peer", body: m.lumen1.ar },
      { from: "opener", body: m.lumen2.ar },
      { from: "peer", body: m.lumen3.ar },
    ],
  },
  {
    opener: ownerEmailOf(companies.nile.ar),
    peer: staffEmail("account_manager"),
    lines: [
      { from: "opener", body: m.nile1.ar },
      { from: "peer", body: m.nile2.ar },
    ],
  },
  {
    opener: staffEmail("director"),
    peer: staffEmail("super_admin"),
    lines: [
      { from: "opener", body: m.team1.ar },
      { from: "peer", body: m.team2.ar },
      { from: "opener", body: m.team3.ar },
    ],
  },
];

/** A few lived-in chats: clients with their Account Manager, and two colleagues. */
export async function seedMessages(ctx: ShowcaseContext): Promise<void> {
  for (const conversation of conversations()) {
    const opener = await ctx.as(conversation.opener);
    const peer = await ctx.as(conversation.peer);
    const chat = await opener.write<{ id: string }>("POST", "/api/messages/chats", {
      kind: "person",
      userId: await ctx.userId(conversation.peer),
    });
    let seq = 0;
    for (const line of conversation.lines) {
      const sender = line.from === "opener" ? opener : peer;
      await send(sender, chat.id, line.body);
      seq += 1;
    }
    // Both sides have read all but the last line, which waits for its reader.
    await markRead(opener, chat.id, seq - 1);
    await markRead(peer, chat.id, seq - 1);
  }
}

const send = (sender: Visitor, chatId: string, body: string) =>
  sender.write("POST", `/api/messages/chats/${chatId}/messages`, {
    body,
    replyToId: null,
    link: null,
    clientRef: randomUUID(),
  });

const markRead = (reader: Visitor, chatId: string, seq: number) =>
  reader.write("POST", `/api/messages/chats/${chatId}/marks`, { seq, read: true });
