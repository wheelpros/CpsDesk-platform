import { randomUUID } from "node:crypto";
import type { DemoText } from "@cpsdesk/db";
import type { Visitor } from "../showcase-api";
import type { ShowcaseContext } from "../showcase-context";

/** One chat: who opens it, with whom, then the lines in order, each by one side. */
interface Conversation {
  opener: string;
  peer: string;
  lines: { from: "opener" | "peer"; body: string }[];
}

/** The lines in turns: one side starts and the other answers. */
const inTurns = (lines: DemoText[], starts: "opener" | "peer"): Conversation["lines"] => {
  const answers = starts === "opener" ? "peer" : "opener";
  return lines.map((line, i) => ({ from: i % 2 === 0 ? starts : answers, body: line.ar }));
};

function conversationsIn(ctx: ShowcaseContext): Conversation[] {
  const { clients, chats } = ctx.sample.texts;
  const manager = ctx.staffEmail("account_manager");
  const ownerOf = (client: { name: DemoText }) => ctx.ownerEmailOf(client.name.ar);
  return [
    { opener: ownerOf(clients.first), peer: manager, lines: inTurns(chats.first, "opener") },
    { opener: ownerOf(clients.second), peer: manager, lines: inTurns(chats.second, "peer") },
    { opener: ownerOf(clients.fourth), peer: manager, lines: inTurns(chats.fourth, "opener") },
    {
      opener: ctx.staffEmail("director"),
      peer: ctx.staffEmail("super_admin"),
      lines: inTurns(chats.team, "opener"),
    },
  ];
}

/** A few lived-in chats: clients with their Account Manager, and two colleagues. */
export async function seedMessages(ctx: ShowcaseContext): Promise<void> {
  for (const conversation of conversationsIn(ctx)) {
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
