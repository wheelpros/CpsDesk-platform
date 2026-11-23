import { describe, expect, it } from "vitest";
import {
  areaPath,
  linePath,
  SPARK_HEIGHT,
  SPARK_WIDTH,
  sparkPoints,
  statusSegments,
} from "./chart-geometry";

describe("sparkline", () => {
  it("spreads the points across the width, highest at the top", () => {
    const points = sparkPoints([0, 5, 10]);
    expect(points.map((p) => p.x)).toEqual([0, SPARK_WIDTH / 2, SPARK_WIDTH]);
    expect(points[2]!.y).toBeLessThan(points[1]!.y);
    expect(points[1]!.y).toBeLessThan(points[0]!.y);
    expect(points[0]!.y).toBeLessThanOrEqual(SPARK_HEIGHT);
  });

  it("draws a flat series along the middle", () => {
    expect(sparkPoints([4, 4, 4]).every((p) => p.y === SPARK_HEIGHT / 2)).toBe(true);
  });

  it("joins the points, and closes the area down to the baseline", () => {
    const points = sparkPoints([1, 1]);
    expect(linePath(points)).toBe("M0 16 L100 16");
    expect(areaPath(points)).toBe("M0 16 L100 16 L100 32 L0 32 Z");
    expect(areaPath([])).toBe("");
  });
});

describe("status bar", () => {
  it("gives each status with tasks its share, New first", () => {
    expect(statusSegments({ todo: 9, in_progress: 6, done: 5 })).toEqual([
      { status: "todo", value: 9, percent: 45, labelled: true },
      { status: "in_progress", value: 6, percent: 30, labelled: true },
      { status: "done", value: 5, percent: 25, labelled: true },
    ]);
  });

  it("leaves out empty statuses and labels only blocks of 10% or more", () => {
    const segments = statusSegments({ todo: 1, in_progress: 0, done: 19 });
    expect(segments.map((s) => [s.status, s.labelled])).toEqual([
      ["todo", false],
      ["done", true],
    ]);
  });

  it("draws nothing when there is nothing", () => {
    expect(statusSegments({ todo: 0, in_progress: 0, done: 0 })).toEqual([]);
  });
});
