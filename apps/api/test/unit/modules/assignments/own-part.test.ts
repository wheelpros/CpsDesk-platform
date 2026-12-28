import { describe, expect, it } from "vitest";
import { planOwnPart, type OwnPart } from "../../../../src/modules/assignments/own-part";

const part = (fields: Partial<OwnPart<"caption" | "link" | "image">> = {}) => ({
  status: "in_progress" as const,
  requireEstimate: false,
  estimateMinutes: null,
  workNote: null,
  inputs: ["caption" as const],
  ...fields,
});
const open = {
  lock: null,
  texts: { caption: "Old words", link: null },
  state: (texts: { caption: string | null; link: string | null }) => ({
    caption: Boolean(texts.caption),
    link: Boolean(texts.link),
    image: false,
  }),
};
const rewrite = (to: string, from = "Old words") => ({ texts: { caption: { from, to } } });

describe("the texts someone was given", () => {
  it("are written when they changed, and only then", () => {
    expect(planOwnPart(part(), open, rewrite("New words"))).toMatchObject({
      texts: { caption: "New words" },
    });
    expect(planOwnPart(part(), open, rewrite("Old words"))).toMatchObject({ texts: {} });
  });

  it("are refused on an input nobody gave them", () => {
    const link = { texts: { link: { from: null, to: "https://acme.example" } } };
    expect(planOwnPart(part(), open, link)).toEqual({ refusal: "not_given" });
  });

  it("are refused while the inputs are locked", () => {
    const locked = { ...open, lock: "review" as const };
    expect(planOwnPart(part(), locked, rewrite("New words"))).toEqual({ refusal: "locked" });
  });

  it("don't overwrite what someone else wrote meanwhile, but let a retry through", () => {
    expect(planOwnPart(part(), open, rewrite("Mine", "What I opened"))).toEqual({
      refusal: "stale",
    });
    expect(planOwnPart(part(), open, rewrite("Old words", "What I opened"))).toMatchObject({
      texts: {},
    });
  });
});

describe("choosing Done", () => {
  const image = part({ inputs: ["caption", "image"] });

  it("needs every input they were given, counting what this save adds", () => {
    expect(planOwnPart(image, open, { status: "done" })).toEqual({
      refusal: "inputs_missing",
      missing: ["image"],
    });
    const empty = { ...open, texts: { caption: "", link: null } };
    const filled = planOwnPart(part(), empty, { status: "done", ...rewrite("Words", "") });
    expect(filled).toMatchObject({ work: { status: "done" }, texts: { caption: "Words" } });
  });

  it("is refused when the same save empties an input", () => {
    expect(planOwnPart(part(), open, { status: "done", ...rewrite("") })).toMatchObject({
      refusal: "inputs_missing",
    });
  });

  it("needs nothing while the inputs are locked, as nobody could add it", () => {
    const locked = { ...open, lock: "published" as const };
    expect(planOwnPart(image, locked, { status: "done" })).toMatchObject({
      work: { status: "done" },
    });
  });
});

describe("the estimate", () => {
  const asked = part({ status: "todo", requireEstimate: true });

  it.each(["in_progress", "done"] as const)("comes with moving to %s when asked for", (status) => {
    expect(planOwnPart(asked, open, { status })).toEqual({ refusal: "estimate_missing" });
    expect(planOwnPart(asked, open, { status, estimateMinutes: 90 })).toMatchObject({
      work: { status, estimateMinutes: 90 },
    });
  });

  it("waits for the work to start, and is settled once it is done", () => {
    const estimate = { estimateMinutes: 30 };
    expect(planOwnPart(part({ status: "todo" }), open, estimate)).toEqual({
      refusal: "estimate_closed",
    });
    expect(planOwnPart(part({ status: "done" }), open, estimate)).toEqual({
      refusal: "estimate_closed",
    });
    expect(planOwnPart(part(), open, estimate)).toMatchObject({ work: estimate });
  });

  it("can be corrected in the save that finishes the work", () => {
    const working = part({ requireEstimate: true, estimateMinutes: 90 });
    const done = { status: "done" as const, estimateMinutes: 60 };
    expect(planOwnPart(working, open, done)).toMatchObject({ work: done });
  });
});

describe("the work note and status", () => {
  it("are written only when they changed", () => {
    const working = part({ workNote: "On it" });
    expect(planOwnPart(working, open, { status: "in_progress", workNote: "On it" })).toEqual({
      texts: {},
      work: {},
    });
    expect(planOwnPart(working, open, { workNote: null })).toMatchObject({
      work: { workNote: null },
    });
  });
});
