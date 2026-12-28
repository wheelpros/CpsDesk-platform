import { describe, expect, it } from "vitest";
import { newMember } from "@/shared/team/team-member";
import { ownChangeOf, ownFieldsOf, ownFieldsProblem } from "./own-member";

const saved = [
  { id: "me", status: "in_progress" as const, estimateMinutes: 90, workNote: "Drafting" },
];
const own = { userId: "me", saved };
const me = { ...newMember("me"), status: "in_progress" as const };

describe("an editor's own card on the team", () => {
  it("opens with their estimate and note", () => {
    expect(ownFieldsOf(own)).toEqual({
      estimate: { hours: "1", minutes: "30" },
      workNote: "Drafting",
    });
    expect(ownFieldsOf({ userId: "other", saved }).workNote).toBe("");
  });

  it("saves nothing while their part is as it was, or they aren't on the team", () => {
    const fields = ownFieldsOf(own);
    expect(ownChangeOf({ teammates: [me], own: fields }, own)).toBeNull();
    expect(ownChangeOf({ teammates: [newMember("other")], own: fields }, own)).toBeNull();
  });

  it("saves their progress, estimate and note together", () => {
    const fields = { estimate: { hours: "2", minutes: "" }, workNote: "Ready" };
    const done = { ...me, status: "done" as const };
    expect(ownChangeOf({ teammates: [done], own: fields }, own)).toEqual({
      status: "done",
      estimateMinutes: 120,
      workNote: "Ready",
    });
  });

  it("asks for the estimate the editor now requires of themselves", () => {
    const fields = { estimate: { hours: "", minutes: "" }, workNote: "" };
    const started = { ...me, requireEstimate: true };
    const values = { teammates: [started], own: fields };
    expect(ownFieldsProblem(values, { userId: "me" })).toBe("estimates.invalid");
    expect(
      ownFieldsProblem({ ...values, teammates: [{ ...started, status: "todo" }] }, own),
    ).toBeNull();
  });
});
