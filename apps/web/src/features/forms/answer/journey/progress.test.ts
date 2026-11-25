import type { FormQuestion } from "@cpsdesk/contracts";
import { describe, expect, it } from "vitest";
import { hasQuarters, reachOf, stopsOf } from "./progress";

const ask = (id: string, required = true): FormQuestion => ({
  id,
  type: "text",
  prompt: id,
  required,
  options: [],
  single: false,
});
const simple = (...ids: string[]) => ({
  sections: [{ title: null, questions: ids.map((id) => ask(id)) }],
});
const sectioned = {
  sections: [
    { title: "First", questions: [ask("a"), ask("b", false)] },
    { title: "Second", questions: [ask("c"), ask("d")] },
  ],
};

describe("stopsOf", () => {
  it("makes each question a stop in a simple form", () => {
    expect(stopsOf(simple("a", "b"), { a: "yes" })).toMatchObject([
      { name: "a", done: true },
      { name: "b", done: false },
    ]);
  });

  it("makes each section a stop, done once nothing required is left", () => {
    expect(stopsOf(sectioned, { a: "yes", c: "yes" })).toEqual([
      { name: "First", done: true, answered: 1, total: 2 },
      { name: "Second", done: false, answered: 1, total: 2 },
    ]);
  });
});

describe("reachOf", () => {
  it("fills up to the first unfinished stop and into it", () => {
    expect(reachOf(stopsOf(simple("a", "b", "c", "d"), { a: "yes", c: "yes" }))).toBe(25);
    expect(reachOf(stopsOf(sectioned, { a: "yes", c: "yes" }))).toBe(75);
    expect(reachOf(stopsOf(simple("a"), { a: "yes" }))).toBe(100);
  });

  it("follows the share answered once there are too many stops to show", () => {
    const ids = Array.from({ length: 10 }, (_, i) => `q${i}`);
    const stops = stopsOf(simple(...ids), { q0: "x", q9: "x" });
    expect(hasQuarters(stops)).toBe(true);
    expect(reachOf(stops)).toBe(20);
  });
});
