import type { AssignmentStatus, StatusCounts } from "@cpsdesk/contracts";

/*
 * The arithmetic behind the dashboard's two charts, kept apart from the
 * markup so it can be tested: the sparkline's path, and the status bar's
 * blocks.
 */

export const SPARK_WIDTH = 100;
export const SPARK_HEIGHT = 32;
const SPARK_PAD = 3;

export interface SparkPoint {
  x: number;
  y: number;
}

/** The values spread across the width, the highest at the top; a flat line sits mid-height. */
export function sparkPoints(values: readonly number[]): SparkPoint[] {
  if (!values.length) return [];
  const max = Math.max(...values);
  const min = Math.min(...values);
  const span = max - min;
  const step = values.length > 1 ? SPARK_WIDTH / (values.length - 1) : 0;
  const usable = SPARK_HEIGHT - 2 * SPARK_PAD;
  return values.map((value, i) => ({
    x: i * step,
    y: span === 0 ? SPARK_HEIGHT / 2 : SPARK_PAD + usable * (1 - (value - min) / span),
  }));
}

export function linePath(points: readonly SparkPoint[]): string {
  return points.map((p, i) => `${i === 0 ? "M" : "L"}${round(p.x)} ${round(p.y)}`).join(" ");
}

/** The line closed down to the baseline, for the faint fill under it. */
export function areaPath(points: readonly SparkPoint[]): string {
  if (!points.length) return "";
  const last = points.at(-1)!;
  return `${linePath(points)} L${round(last.x)} ${SPARK_HEIGHT} L0 ${SPARK_HEIGHT} Z`;
}

const round = (n: number) => Math.round(n * 100) / 100;

export interface StatusSegment {
  status: AssignmentStatus;
  value: number;
  /** Rounded share of the total, for the label and the tooltip. */
  percent: number;
  /** Wide enough (10% or more) to carry its percentage inside. */
  labelled: boolean;
}

const ORDER: readonly AssignmentStatus[] = ["todo", "in_progress", "done"];

/** One block per status with tasks, New first, sized by its share. */
export function statusSegments(counts: StatusCounts): StatusSegment[] {
  const total = counts.todo + counts.in_progress + counts.done;
  if (total === 0) return [];
  return ORDER.filter((status) => counts[status] > 0).map((status) => {
    const share = (counts[status] / total) * 100;
    return { status, value: counts[status], percent: Math.round(share), labelled: share >= 10 };
  });
}
