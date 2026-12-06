import type { Message } from "@cpsdesk/contracts";
import { describe, expect, it } from "vitest";
import { linkedIn } from "./linked-in";

const card = (id: string) => ({ type: "project" as const, id, projectId: null, title: id });
const message = (link: ReturnType<typeof card> | null) => ({ link }) as Message;

describe("linkedIn", () => {
  it("lists each linked item once, the latest first", () => {
    const messages = [message(card("a")), message(null), message(card("b")), message(card("a"))];
    expect(linkedIn(messages).map((c) => c.id)).toEqual(["a", "b"]);
  });
});
