import type { TFunction } from "i18next";
import { describe, expect, it } from "vitest";
import { ApiRequestError } from "./api";
import { errorMessage } from "./error-message";

const t = ((key: string) => key) as unknown as TFunction;
const failed = (status: number, code: string) => new ApiRequestError(status, code, "");

describe("what a failed request says", () => {
  it("is the page's own words for the status, or the fallback", () => {
    expect(errorMessage(failed(409, "conflict"), t, { 409: "page.stale" })).toBe("page.stale");
    expect(errorMessage(failed(500, "internal_error"), t)).toBe("errors.saveFailed");
    expect(errorMessage(new TypeError(), t)).toBe("errors.network");
  });

  it("is the demo's reason when a private demo refuses, whatever the page expects", () => {
    const own = { 403: "errors.noAccess" };
    expect(errorMessage(failed(403, "demo_refused"), t, own)).toBe("demo.refused");
    expect(errorMessage(failed(403, "demo_limit_reached"), t, own)).toBe("demo.limitReached");
    expect(errorMessage(failed(403, "forbidden"), t, own)).toBe("errors.noAccess");
  });
});
