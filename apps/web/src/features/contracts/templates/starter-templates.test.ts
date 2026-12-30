import { contractBlanks } from "@cpsdesk/contracts";
import i18n from "i18next";
import { expect, it } from "vitest";
import "@/shared/i18n/i18n";
import { isStarter, STARTER_KEYS, startFromStarter } from "./starter-templates";

const start = (key: (typeof STARTER_KEYS)[number]) =>
  startFromStarter(key, "en", i18n.getFixedT("en"));

it("leaves only what is different for every client to write", () => {
  for (const key of STARTER_KEYS) {
    const written = { title: "Website", startsOn: "2027-01-01", endsOn: "2027-06-30" };
    const blanks = contractBlanks("written", { ...written, text: start(key).text });
    expect(blanks.map((blank) => blank.part)).toEqual([
      "purpose",
      "scopeIncluded",
      "price",
      "schedule",
      "milestones",
    ]);
  }
});

it("tells a starter from a template the agency saved", () => {
  expect(STARTER_KEYS.every(isStarter)).toBe(true);
  expect(isStarter("6f3c3e0a-0c2b-4d8e-9b1a-2f6a1c0d4e5f")).toBe(false);
  expect(isStarter(undefined)).toBe(false);
});
