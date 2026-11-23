import { describe, expect, it } from "vitest";
import { DONUT_RADIUS, donutArcs, gapUnits } from "./donut-arcs";

const parts = (todo: number, inProgress: number, done: number) => [
  { key: "todo" as const, value: todo },
  { key: "in_progress" as const, value: inProgress },
  { key: "done" as const, value: done },
];

describe("donut arcs", () => {
  it("has a ring of circumference 100", () => {
    expect(2 * Math.PI * DONUT_RADIUS).toBeCloseTo(100);
  });

  it("draws nothing when there is nothing", () => {
    expect(donutArcs(parts(0, 0, 0), 1)).toEqual([]);
  });

  it("gives each slice its share, starting where the last one ended", () => {
    const arcs = donutArcs(parts(1, 1, 2), 0);
    expect(arcs.map((arc) => [arc.key, arc.share, arc.dashOffset])).toEqual([
      ["todo", 25, -0],
      ["in_progress", 25, -25],
      ["done", 50, -50],
    ]);
    expect(arcs[2]!.dashArray).toBe("50 50");
  });

  it("shortens each slice by the gap and centres it in its share", () => {
    const [first, second] = donutArcs(parts(1, 1, 0), 2);
    expect(first!.dashArray).toBe("48 52");
    expect(first!.dashOffset).toBe(-1);
    expect(second!.dashOffset).toBe(-51);
  });

  it("draws a lone status as a whole ring, without a gap", () => {
    const arcs = donutArcs(parts(0, 3, 0), 2);
    expect(arcs).toHaveLength(1);
    expect(arcs[0]).toMatchObject({ key: "in_progress", share: 100, percent: 100 });
    expect(arcs[0]!.dashArray).toBe("100 0");
  });

  it("keeps a tiny slice visible and rounds its percentage", () => {
    const arcs = donutArcs(parts(1, 0, 999), 2);
    expect(arcs[0]!.dashArray.startsWith("0.1 ")).toBe(true);
    expect(arcs[0]!.percent).toBe(0);
    expect(arcs[1]!.percent).toBe(100);
  });

  it("turns a pixel gap into ring units for the drawn size", () => {
    // A 150px donut's ring is about 357px round, so 2px is about 0.56 units.
    expect(gapUnits(150)).toBeCloseTo(0.56, 2);
    expect(gapUnits(300)).toBeCloseTo(gapUnits(150) / 2);
  });
});
