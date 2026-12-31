import { CONTRACT_SECTION_KEYS } from "@cpsdesk/contracts";
import { expect, it } from "vitest";
import { CONTRACT_STEPS, STEP_SECTIONS, stepOf } from "./contract-steps";

it("asks for every section in exactly one step", () => {
  const asked = CONTRACT_STEPS.flatMap((step) => STEP_SECTIONS[step]);
  expect([...asked].sort()).toEqual([...CONTRACT_SECTION_KEYS].sort());
});

it.each([
  [{ part: "title" }, "name"],
  [{ part: "type" }, "name"],
  [{ part: "secondParty" }, "client"],
  [{ part: "scopeIncluded" }, "work"],
  [{ part: "price" }, "money"],
  [{ part: "endsOn" }, "dates"],
  [{ part: "milestones" }, "dates"],
  [{ part: "revisionCount" }, "revisions"],
  [{ part: "governingLaw" }, "more"],
  [{ part: "own", id: "1", input: "title" }, "more"],
  [{ part: "signatures" }, "send"],
] as const)("sends the reader of %o to the %s step", (place, step) => {
  expect(stepOf(place)).toBe(step);
});
