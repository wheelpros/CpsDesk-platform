import { CONTRACT_FIELDS, EXTRA_CONTRACT_SECTIONS } from "@cpsdesk/contracts";
import i18n from "i18next";
import { beforeAll, expect, it } from "vitest";
import { loadTexts } from "@/shared/i18n/load-texts";
import "@/shared/i18n/i18n";
import { inLanguage, roundsText, standardFields } from "./standard-wording";

const en = () => i18n.getFixedT("en");
const de = () => i18n.getFixedT("de");

beforeAll(() => loadTexts("de"));

it("has a standard wording for everything but what only the person knows", () => {
  const fields = standardFields(en());
  expect(CONTRACT_FIELDS.filter((field) => !(field in fields))).toEqual([
    "purpose",
    "scopeIncluded",
    "price",
    "schedule",
    "milestones",
  ]);
  expect(Object.values(fields).filter((text) => text.startsWith("contracts."))).toEqual([]);
});

it("moves ready-made texts to another language and leaves the person's own", () => {
  const written = {
    fields: { tax: standardFields(en()).tax, revisionCount: roundsText(en(), 2), price: "$900" },
    sections: [...EXTRA_CONTRACT_SECTIONS],
    own: [],
  };
  expect(inLanguage(written, en(), de()).fields).toEqual({
    tax: standardFields(de()).tax,
    revisionCount: roundsText(de(), 2),
    price: "$900",
  });
});
