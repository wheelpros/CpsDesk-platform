import { describe, expect, it } from "vitest";
import { askBodyOf, dontAsk } from "./ask-on-save";

describe("asking the client once something is saved", () => {
  it("asks the person chosen, or the owner when nobody was", () => {
    const approver = { id: "p1", name: "Nora" };
    expect(askBodyOf({ wanted: true, approver, note: " Look " })).toEqual({
      note: "Look",
      memberId: "p1",
    });
    expect(askBodyOf({ ...dontAsk(), wanted: true })).toEqual({ note: null, memberId: null });
  });
});
