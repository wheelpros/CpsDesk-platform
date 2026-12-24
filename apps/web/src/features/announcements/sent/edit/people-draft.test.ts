import { describe, expect, it } from "vitest";
import { hasNobody, peopleChanges, peopleOf, toRecipients } from "./people-draft";

const lina = { id: "lina", name: "Lina" };
const sara = { id: "sara", name: "Sara" };
const omar = { id: "omar", name: "Omar" };
const chosen = { everyone: false, people: [lina, sara], addable: [omar] };
const everyone = { everyone: true, people: [lina, sara], addable: [omar] };

describe("changing who has a sent announcement", () => {
  it("saves nothing about people while the same ones keep it", () => {
    expect(toRecipients(chosen, peopleOf(chosen))).toBeUndefined();
    expect(toRecipients(everyone, peopleOf(everyone))).toBeUndefined();
    expect(peopleChanges(everyone, peopleOf(everyone))).toEqual({ added: [], removed: [] });
  });

  it("finds who is added and removed", () => {
    const draft = { everyone: false, recipientIds: ["lina", "omar"] };
    expect(peopleChanges(chosen, draft)).toEqual({ added: [omar], removed: [sara] });
    expect(toRecipients(chosen, draft)).toEqual(draft);
  });

  it("adds everyone else when it widens, even if there is nobody else", () => {
    const draft = { ...peopleOf(chosen), everyone: true };
    expect(peopleChanges(chosen, draft)).toEqual({ added: [omar], removed: [] });
    expect(toRecipients({ ...chosen, addable: [] }, draft)).toEqual({
      everyone: true,
      recipientIds: [],
    });
  });

  it("needs somebody, unless the list was already empty", () => {
    const nobody = { everyone: false, recipientIds: [] };
    expect(hasNobody(chosen, nobody)).toBe(true);
    expect(hasNobody({ everyone: false, people: [], addable: [omar] }, nobody)).toBe(false);
  });
});
