import { describe, expect, it } from "vitest";
import {
  firstMinute,
  hoursFor,
  isClosed,
  placeEntries,
  rowsOf,
  timeOfMinute,
} from "./time-grid-layout";

const at = (id: string, time: string | null, minutes?: number) => ({ id, time, minutes });
const summary = (entries: ReturnType<typeof at>[]) =>
  placeEntries(entries).map((p) => [p.entry.id, p.column, p.columns]);

describe("time grid layout", () => {
  it("places an entry at its start for its length", () => {
    expect(placeEntries([at("a", "14:30", 45)])[0]).toMatchObject({ start: 870, end: 915 });
  });

  it("leaves out entries without a time", () => {
    expect(placeEntries([at("a", null)])).toEqual([]);
  });

  it("gives short entries and those without a length a readable height", () => {
    const [short, none] = placeEntries([at("a", "09:00", 5), at("b", "11:00")]);
    expect(short).toMatchObject({ start: 540, end: 570 });
    expect(none).toMatchObject({ start: 660, end: 690 });
  });

  it("keeps an entry that runs past midnight inside its day", () => {
    expect(placeEntries([at("a", "23:00", 120)])[0]).toMatchObject({ start: 1380, end: 1440 });
    expect(placeEntries([at("a", "23:50", 15)])[0]).toMatchObject({ start: 1410, end: 1440 });
  });

  it("puts overlapping entries side by side", () => {
    expect(summary([at("b", "09:30", 60), at("a", "09:00", 60)])).toEqual([
      ["a", 0, 2],
      ["b", 1, 2],
    ]);
  });

  it("keeps back-to-back entries at full width", () => {
    expect(summary([at("a", "09:00", 60), at("b", "10:00", 60)])).toEqual([
      ["a", 0, 1],
      ["b", 0, 1],
    ]);
  });

  it("reuses a freed column within a run of overlaps", () => {
    expect(summary([at("a", "09:00", 120), at("b", "09:00", 60), at("c", "10:00", 60)])).toEqual([
      ["a", 0, 2],
      ["b", 1, 2],
      ["c", 1, 2],
    ]);
  });

  it("draws 07:00 to 21:00, widened to whole hours around other entries", () => {
    expect(hoursFor([])).toEqual({ from: 7, to: 21 });
    expect(hoursFor(placeEntries([at("a", "05:45", 30), at("b", "21:30", 45)]))).toEqual({
      from: 5,
      to: 23,
    });
  });

  it("starts at the earliest entry, or eight in the morning", () => {
    expect(firstMinute([])).toBe(480);
    expect(firstMinute(placeEntries([at("a", "13:00"), at("b", "10:15")]))).toBe(615);
  });

  it("splits the hours into half-hour rows", () => {
    expect(rowsOf({ from: 7, to: 9 }).map(timeOfMinute)).toEqual([
      "07:00",
      "07:30",
      "08:00",
      "08:30",
    ]);
  });

  it("closes rows no open span covers whole", () => {
    const open = [{ start: 540, end: 615 }];
    expect([510, 540, 570, 600].map((row) => isClosed(row, open))).toEqual([
      true,
      false,
      false,
      true,
    ]);
  });
});
