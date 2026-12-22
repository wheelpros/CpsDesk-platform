import { describe, expect, it } from "vitest";
import { ringArcs, ringShares, ringTotal } from "./ring-geometry";

const parts = (...counts: number[]) =>
  counts.map((count, i) => ({ status: `s${i}`, label: `Status ${i}`, colour: `c${i}`, count }));

describe("ringTotal", () => {
  it("adds up every status", () => {
    expect(ringTotal(parts(3, 5, 2))).toBe(10);
    expect(ringTotal(parts(0, 0, 0))).toBe(0);
  });
});

describe("ringShares", () => {
  it("always adds up to 100", () => {
    for (const p of [parts(1, 1, 1, 0), parts(3, 3, 1, 7), parts(1, 2, 3, 1)]) {
      expect(ringShares(p).reduce((a, b) => a + b, 0)).toBe(100);
    }
  });

  it("gives nothing to a status without records", () => {
    expect(ringShares(parts(0, 1, 1, 1))[0]).toBe(0);
    expect(ringShares(parts(0, 0, 0, 0))).toEqual([0, 0, 0, 0]);
  });
});

describe("ringArcs", () => {
  it("leaves a gap between parts, and none when there is only one", () => {
    expect(
      ringArcs(parts(1, 1, 0, 0), 100, 4).map(({ length, offset }) => [length, offset]),
    ).toEqual([
      [46, 2],
      [46, 52],
    ]);
    expect(ringArcs(parts(0, 0, 0, 5), 100, 4)).toMatchObject([{ length: 100, offset: 0 }]);
  });

  it("keeps a tiny part visible", () => {
    const [first] = ringArcs(parts(1, 0, 0, 999), 100, 4);
    expect(first!.length).toBe(1);
  });

  it("draws nothing when there is nothing", () => {
    expect(ringArcs(parts(0, 0, 0), 100, 4)).toEqual([]);
  });
});
