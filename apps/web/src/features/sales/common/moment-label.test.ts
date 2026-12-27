import i18n from "i18next";
import { beforeAll, describe, expect, it } from "vitest";
import strings from "../site/sales-strings.json" with { type: "json" };
import { momentLabel } from "./moment-label";

const now = new Date(2026, 11, 27, 15, 0);
const at = (day: number, hour: number) => new Date(2026, 11, day, hour, 5).toISOString();
const label = (iso: string) => momentLabel(iso, "en", i18n.t, now);

describe("when something happened", () => {
  beforeAll(() => i18n.init({ lng: "en", resources: { en: { translation: strings } } }));

  it("gives the time today and yesterday", () => {
    expect(label(at(27, 9))).toBe("Today, 09:05");
    expect(label(at(26, 23))).toBe("Yesterday, 23:05");
  });

  it("gives the date before that", () => {
    expect(label(at(25, 9))).toBe("25 Dec 2026");
  });

  it("calls a clock that runs a little ahead today", () => {
    expect(label(at(28, 0))).toBe("Today, 00:05");
  });
});
