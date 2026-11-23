/*
 * The status donut's geometry. The ring's radius gives it a circumference of
 * exactly 100, so a slice's share of the total is its dash length, and each
 * slice starts where the one before it ended.
 */

export const DONUT_VIEWBOX = 42;
export const DONUT_CENTRE = DONUT_VIEWBOX / 2;
export const DONUT_RADIUS = 100 / (2 * Math.PI);
export const DONUT_STROKE = 5;

export interface DonutPart<K extends string> {
  key: K;
  value: number;
}

export interface DonutArc<K extends string> extends DonutPart<K> {
  /** The slice's share of the total, out of 100. */
  share: number;
  /** Rounded, for the tooltip. */
  percent: number;
  /** stroke-dasharray: the visible length, then the rest of the ring. */
  dashArray: string;
  /** stroke-dashoffset: where the slice starts along the ring. */
  dashOffset: number;
}

/** A gap of so many pixels, in ring units, for a donut drawn so many pixels wide. */
export function gapUnits(sizePx: number, gapPx = 2): number {
  const ringPx = ((2 * DONUT_RADIUS) / DONUT_VIEWBOX) * sizePx * Math.PI;
  return (gapPx / ringPx) * 100;
}

/**
 * One arc per part with a value, in the parts' order, each a gap shorter so
 * the slices stand apart. A lone slice is a whole ring, with no gap.
 */
export function donutArcs<K extends string>(
  parts: readonly DonutPart<K>[],
  gap: number,
): DonutArc<K>[] {
  const total = parts.reduce((sum, part) => sum + part.value, 0);
  if (total <= 0) return [];
  const shown = parts.filter((part) => part.value > 0);
  const spacing = shown.length > 1 ? gap : 0;
  let start = 0;
  return shown.map((part) => {
    const share = (part.value / total) * 100;
    const length = Math.max(share - spacing, 0.1);
    const arc = {
      ...part,
      share,
      percent: Math.round(share),
      dashArray: `${length} ${100 - length}`,
      dashOffset: -(start + spacing / 2),
    };
    start += share;
    return arc;
  });
}
