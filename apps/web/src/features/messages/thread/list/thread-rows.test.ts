import type { Message } from "@cpsdesk/contracts";
import { describe, expect, it } from "vitest";
import { threadRows } from "./thread-rows";

const message = (seq: number, day: number, mine = false): Message =>
  ({
    id: `m${seq}`,
    seq,
    sender: { id: mine ? "me" : "them", name: "", mine },
    createdAt: new Date(2026, 11, day, 10, seq).toISOString(),
  }) as Message;

const kinds = (rows: ReturnType<typeof threadRows>) =>
  rows.map((row) =>
    row.kind === "message" ? `${row.message.seq}${row.follows ? "+" : ""}` : row.kind,
  );

describe("threadRows", () => {
  it("draws a line at each new day and joins a sender's run of messages", () => {
    const rows = threadRows([message(1, 4), message(2, 4), message(3, 5, true)], null);
    expect(kinds(rows)).toEqual(["day", "1", "2+", "day", "3"]);
  });

  it("marks where unread messages start, skipping the reader's own", () => {
    const rows = threadRows([message(1, 5), message(2, 5, true), message(3, 5)], 2);
    expect(kinds(rows)).toEqual(["day", "1", "2", "unread", "3"]);
  });

  it("has no unread line once everything is read", () => {
    expect(kinds(threadRows([message(1, 5)], null))).toEqual(["day", "1"]);
  });
});
