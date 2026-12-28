import { describe, expect, it } from "vitest";
import { asksEstimate, estimateProblem, estimateToSave, type EstimatedWork } from "./own-estimate";

const part = (overrides: Partial<EstimatedWork> = {}): EstimatedWork => ({
  status: "todo",
  requireEstimate: true,
  estimateMinutes: null,
  ...overrides,
});
const none = { hours: "", minutes: "" };
const hour = { hours: "1", minutes: "" };

describe("someone's own estimate", () => {
  it("is asked for where the editor wants one, or where there is one to change", () => {
    expect(asksEstimate(part(), "todo")).toBe(true);
    expect(asksEstimate(part({ requireEstimate: false }), "in_progress")).toBe(false);
    expect(asksEstimate(part({ requireEstimate: false, estimateMinutes: 30 }), "done")).toBe(true);
  });

  it("is settled once the work is done, unless it is still owed", () => {
    expect(asksEstimate(part({ status: "done", estimateMinutes: 30 }), "done")).toBe(false);
    expect(asksEstimate(part({ status: "done", estimateMinutes: 30 }), "in_progress")).toBe(true);
    expect(asksEstimate(part({ status: "done" }), "done")).toBe(true);
  });

  it("can wait while the work is still to do", () => {
    expect(estimateProblem(part(), "todo", none)).toBeNull();
    expect(estimateProblem(part(), "in_progress", none)).toBe("estimates.invalid");
    expect(estimateProblem(part(), "done", { hours: "1", minutes: "75" })).toBe(
      "estimates.invalid",
    );
    expect(estimateProblem(part(), "in_progress", hour)).toBeNull();
  });

  it("is sent only for work that has started", () => {
    expect(estimateToSave(part(), "in_progress", hour)).toBe(60);
    expect(estimateToSave(part(), "todo", hour)).toBeUndefined();
    expect(estimateToSave(part({ requireEstimate: false }), "done", hour)).toBeUndefined();
  });
});
