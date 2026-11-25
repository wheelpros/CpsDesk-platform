import { describe, expect, it } from "vitest";
import { saveLabelOf, visibilityOf } from "./phase-schedule";

const today = "2026-11-23";

describe("visibilityOf", () => {
  it("keeps a phase with neither a date nor the switch a draft", () => {
    expect(visibilityOf(null, false, today)).toBe("draft");
  });

  it("publishes with the switch or a date that has come", () => {
    expect(visibilityOf(null, true, today)).toBe("published");
    expect(visibilityOf(today, false, today)).toBe("published");
    expect(visibilityOf("2026-11-01", false, today)).toBe("published");
  });

  it("holds back a phase dated later, even with the switch on", () => {
    expect(visibilityOf("2026-12-01", false, today)).toBe("scheduled");
    expect(visibilityOf("2026-12-01", true, today)).toBe("scheduled");
  });
});

describe("saveLabelOf", () => {
  it("names what saving does", () => {
    expect(saveLabelOf(false, "draft")).toBe("projects.phaseForm.saveDraft");
    expect(saveLabelOf(false, "scheduled")).toBe("projects.phaseForm.schedule");
    expect(saveLabelOf(false, "published")).toBe("projects.phaseForm.publish");
    expect(saveLabelOf(true, "draft")).toBe("projects.phaseForm.update");
  });
});
