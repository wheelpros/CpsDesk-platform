/** One status in a ring: what it is called, its colour and how many records it holds. */
export interface RingPart<S extends string> {
  status: S;
  label: string;
  /** A chart token, such as `var(--chart-new)`. */
  colour: string;
  count: number;
}

type Counted = Pick<RingPart<string>, "count">;

export const ringTotal = (parts: readonly Counted[]) =>
  parts.reduce((total, { count }) => total + count, 0);

/** Whole percentages that add up to exactly 100: the largest remainders round up. */
export function ringShares(parts: readonly Counted[]): number[] {
  const total = ringTotal(parts);
  if (!total) return parts.map(() => 0);
  const exact = parts.map(({ count }) => (100 * count) / total);
  const shares = exact.map(Math.floor);
  const left = 100 - shares.reduce((sum, share) => sum + share, 0);
  exact
    .map((value, i) => ({ i, rest: value - shares[i]! }))
    .sort((a, b) => b.rest - a.rest)
    .slice(0, left)
    .forEach(({ i }) => {
      shares[i]! += 1;
    });
  return shares;
}

export interface RingArc<S extends string> {
  status: S;
  colour: string;
  /** Along the circle, in its own length units. */
  length: number;
  offset: number;
}

/** One arc for each status that has records, with a gap between neighbours. */
export function ringArcs<S extends string>(
  parts: readonly RingPart<S>[],
  around: number,
  gap: number,
): RingArc<S>[] {
  const total = ringTotal(parts);
  const filled = parts.filter(({ count }) => count > 0);
  const space = filled.length > 1 ? gap : 0;
  let before = 0;
  return filled.map(({ status, colour, count }) => {
    const whole = (around * count) / total;
    const arc = { status, colour, length: Math.max(1, whole - space), offset: before + space / 2 };
    before += whole;
    return arc;
  });
}
