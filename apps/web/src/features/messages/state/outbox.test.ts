import type { Message } from "@cpsdesk/contracts";
import { describe, expect, it } from "vitest";
import { stillOnTheWay, type OutgoingMessage } from "./outbox";

const outgoing = (clientRef: string): OutgoingMessage => ({
  clientRef,
  chatId: "chat",
  body: "Hello",
  replyTo: null,
  link: null,
  createdAt: "2026-12-06T10:00:00.000Z",
  failed: false,
});
const arrived = (clientRef: string | null) => ({ clientRef }) as Message;

describe("stillOnTheWay", () => {
  it("drops a send once the chat holds it, even before the send has answered", () => {
    const items = [outgoing("a"), outgoing("b")];
    expect(stillOnTheWay(items, [arrived("a"), arrived(null)])).toEqual([outgoing("b")]);
  });
});
