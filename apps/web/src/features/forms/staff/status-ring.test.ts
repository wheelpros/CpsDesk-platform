import { describe, expect, it } from "vitest";
import { ringArcs, ringShares } from "./status-ring";

const counts = (review: number, with_client: number, returned: number, completed: number) => ({
  review,
  with_client,
  returned,
  completed,
  withdrawn: 99,
});

describe("ringShares", () => {
  it("always adds up to 100", () => {
    for (const c of [counts(1, 1, 1, 0), counts(3, 3, 1, 7), counts(1, 2, 3, 1)]) {
      expect(ringShares(c).reduce((a, b) => a + b, 0)).toBe(100);
    }
  });

  it("gives nothing to a status without forms", () => {
    expect(ringShares(counts(0, 1, 1, 1))[0]).toBe(0);
    expect(ringShares(counts(0, 0, 0, 0))).toEqual([0, 0, 0, 0]);
  });
});

describe("ringArcs", () => {
  it("leaves a gap between parts, and none when there is only one", () => {
    expect(
      ringArcs(counts(1, 1, 0, 0), 100, 4).map(({ length, offset }) => [length, offset]),
    ).toEqual([
      [46, 2],
      [46, 52],
    ]);
    expect(ringArcs(counts(0, 0, 0, 5), 100, 4)).toMatchObject([{ length: 100, offset: 0 }]);
  });

  it("keeps a tiny part visible", () => {
    const [first] = ringArcs(counts(1, 0, 0, 999), 100, 4);
    expect(first!.length).toBe(1);
  });
});
