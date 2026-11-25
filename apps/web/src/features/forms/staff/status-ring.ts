import type { FormStatus, FormStatusCounts } from "@cpsdesk/contracts";

/** The statuses a form moves through, each with its part of the ring. */
export const RING_STATUSES = [
  { status: "review", colour: "var(--chart-progress)" },
  { status: "with_client", colour: "var(--chart-new)" },
  { status: "returned", colour: "var(--chart-overdue)" },
  { status: "completed", colour: "var(--chart-done)" },
] as const satisfies readonly { status: FormStatus; colour: string }[];

export type RingStatus = (typeof RING_STATUSES)[number]["status"];

export const ringTotal = (counts: FormStatusCounts) =>
  RING_STATUSES.reduce((total, { status }) => total + counts[status], 0);

/** Whole percentages that add up to exactly 100: the largest remainders round up. */
export function ringShares(counts: FormStatusCounts): number[] {
  const total = ringTotal(counts);
  if (!total) return RING_STATUSES.map(() => 0);
  const exact = RING_STATUSES.map(({ status }) => (100 * counts[status]) / total);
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

export interface RingArc {
  status: RingStatus;
  colour: string;
  /** Along the circle, in its own length units. */
  length: number;
  offset: number;
}

/** One arc for each status that has forms, with a gap between neighbours. */
export function ringArcs(counts: FormStatusCounts, around: number, gap: number): RingArc[] {
  const total = ringTotal(counts);
  const filled = RING_STATUSES.filter(({ status }) => counts[status] > 0);
  const space = filled.length > 1 ? gap : 0;
  let before = 0;
  return filled.map(({ status, colour }) => {
    const whole = (around * counts[status]) / total;
    const arc = { status, colour, length: Math.max(1, whole - space), offset: before + space / 2 };
    before += whole;
    return arc;
  });
}
