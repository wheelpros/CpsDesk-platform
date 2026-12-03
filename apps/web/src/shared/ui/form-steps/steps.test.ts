import { describe, expect, it } from "vitest";
import { nextStep, previousStep, stepsPassed, stepsWithErrors } from "./steps";

const STEPS = ["details", "team", "publish"] as const;
const FIELDS = { details: ["title", "link"], team: ["notes"], publish: ["date"] } as const;

describe("form steps", () => {
  it("marks the steps holding failed fields, in order", () => {
    expect(stepsWithErrors(STEPS, FIELDS, { notes: {}, title: {} })).toEqual(["details", "team"]);
    expect(stepsWithErrors(STEPS, FIELDS, {})).toEqual([]);
  });

  it("moves between neighbouring steps and stops at the ends", () => {
    expect(nextStep(STEPS, "details")).toBe("team");
    expect(nextStep(STEPS, "publish")).toBeNull();
    expect(previousStep(STEPS, "details")).toBeNull();
    expect(previousStep(STEPS, "publish")).toBe("team");
  });

  it("checks the steps left behind when moving on, and none when going back", () => {
    expect(stepsPassed(STEPS, "details", "team")).toEqual(["details"]);
    expect(stepsPassed(STEPS, "details", "publish")).toEqual(["details", "team"]);
    expect(stepsPassed(STEPS, "publish", "details")).toEqual([]);
    expect(stepsPassed(STEPS, "team", "team")).toEqual([]);
  });
});
