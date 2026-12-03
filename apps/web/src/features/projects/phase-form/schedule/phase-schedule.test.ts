import { describe, expect, it } from "vitest";
import { publishLabelOf, visibilityAfterSave } from "./phase-schedule";

const today = "2026-11-23";

describe("visibilityAfterSave", () => {
  it("keeps a draft hidden, whatever date was picked", () => {
    expect(visibilityAfterSave("", "draft", today)).toBe("draft");
    expect(visibilityAfterSave("2026-12-01", "draft", today)).toBe("draft");
  });

  it("publishes now without a date, or with one that has come", () => {
    expect(visibilityAfterSave("", "publish", today)).toBe("published");
    expect(visibilityAfterSave(today, "publish", today)).toBe("published");
    expect(visibilityAfterSave("2026-11-01", "publish", today)).toBe("published");
  });

  it("holds back a phase dated later", () => {
    expect(visibilityAfterSave("2026-12-01", "publish", today)).toBe("scheduled");
  });
});

describe("publishLabelOf", () => {
  it("names what publishing does", () => {
    expect(publishLabelOf(false, "published")).toBe("projects.phaseForm.publish");
    expect(publishLabelOf(false, "scheduled")).toBe("projects.phaseForm.schedule");
    expect(publishLabelOf(true, "scheduled")).toBe("projects.phaseForm.schedule");
    expect(publishLabelOf(true, "published")).toBe("projects.phaseForm.saveChanges");
  });
});
