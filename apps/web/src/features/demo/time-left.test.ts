import { describe, expect, it } from "vitest";
import { timeLeft } from "./time-left";

const now = new Date("2027-01-10T12:00:00Z");
const left = (endsAt: string) => timeLeft(endsAt, now);

describe("the time a demo has left", () => {
  it("starts at the days it was given", () => {
    expect(left("2027-01-17T11:59:58Z")).toEqual({ unit: "days", count: 7 });
  });

  it("doesn't start another day or hour for a clock that is a little behind", () => {
    expect(left("2027-01-11T12:00:50Z")).toEqual({ unit: "hours", count: 24 });
    expect(left("2027-01-17T12:00:50Z")).toEqual({ unit: "days", count: 7 });
    expect(left("2027-01-10T14:00:50Z")).toEqual({ unit: "hours", count: 2 });
  });

  it("turns to hours on the last day", () => {
    expect(left("2027-01-11T12:01:01Z")).toEqual({ unit: "days", count: 2 });
    expect(left("2027-01-11T12:00:00Z")).toEqual({ unit: "hours", count: 24 });
    expect(left("2027-01-10T14:30:00Z")).toEqual({ unit: "hours", count: 3 });
  });

  it("never falls below an hour, since the page changes when it ends", () => {
    expect(left("2027-01-10T12:05:00Z")).toEqual({ unit: "hours", count: 1 });
    expect(left("2027-01-10T11:00:00Z")).toEqual({ unit: "hours", count: 1 });
  });
});
