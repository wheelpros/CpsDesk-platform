import { beforeEach, describe, expect, it } from "vitest";
import { blankDraft } from "./draft";
import { dropDraft, keepDraft, loadDraft } from "./draft-storage";

const slot = { userId: "u1", what: "new", version: null };
const draft = { ...blankDraft(), title: "Brief" };

describe("draft storage", () => {
  beforeEach(() => localStorage.clear());

  it("gives the work back to the person who started it", () => {
    keepDraft(slot, draft);
    expect(loadDraft(slot)).toEqual(draft);
    expect(loadDraft({ ...slot, userId: "u2" })).toBeNull();
    dropDraft(slot);
    expect(loadDraft(slot)).toBeNull();
  });

  it("drops work on a version that has moved on", () => {
    keepDraft({ ...slot, what: "f1", version: 1 }, draft);
    expect(loadDraft({ ...slot, what: "f1", version: 2 })).toBeNull();
  });

  it("ignores what it can't read", () => {
    localStorage.setItem("cpsdesk.form-draft.u1.new", "{broken");
    expect(loadDraft(slot)).toBeNull();
  });
});
