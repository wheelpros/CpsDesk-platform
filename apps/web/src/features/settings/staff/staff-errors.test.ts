import type { TFunction } from "i18next";
import { describe, expect, it } from "vitest";
import { ApiRequestError } from "@/shared/lib/api";
import { staffErrorMessage } from "./staff-errors";

const t = ((key: string) => key) as unknown as TFunction;

describe("staffErrorMessage", () => {
  it("names the rule that refused the change", () => {
    const refused = new ApiRequestError(403, "director.active", "You can't make this change");
    expect(staffErrorMessage(refused, t)).toBe("settings.refusals.director_active");
    const loop = new ApiRequestError(400, "reports_to_loop", "Loop");
    expect(staffErrorMessage(loop, t)).toBe("settings.refusals.reports_to_loop");
  });

  it("falls back to the general sentence for anything else", () => {
    expect(staffErrorMessage(new ApiRequestError(500, "internal_error", "x"), t)).toBe(
      "errors.saveFailed",
    );
  });
});
