import { expect, it } from "vitest";
import { parseChoice } from "./recording-choice";

it("keeps an answer that was given", () => {
  expect(parseChoice("allowed")).toBe("allowed");
  expect(parseChoice("declined")).toBe("declined");
});

it("counts anything else as not asked yet", () => {
  expect(parseChoice(null)).toBeNull();
  expect(parseChoice("yes")).toBeNull();
});
