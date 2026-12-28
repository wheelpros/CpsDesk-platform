import type { TFunction } from "i18next";
import { describe, expect, it } from "vitest";
import { ApiRequestError } from "@/shared/lib/api";
import { demoError } from "./demo-error";

const t = ((key: string) => key) as unknown as TFunction;
const failed = (status: number, code: string) => new ApiRequestError(status, code, "");

describe("why a demo couldn't change", () => {
  it("has words for each refusal", () => {
    expect(demoError(failed(409, "demo_links_full"), t)).toBe("sales.demos.errors.full");
    expect(demoError(failed(409, "demo_site_down"), t)).toBe("sales.demos.errors.siteDown");
    expect(demoError(failed(409, "demo_already_sent"), t)).toBe("sales.demos.errors.alreadySent");
    expect(demoError(failed(409, "demo_gone"), t)).toBe("sales.demos.errors.gone");
    expect(demoError(failed(409, "demo_not_open"), t)).toBe("sales.demos.errors.notOpen");
    expect(demoError(failed(409, "email_not_sent"), t)).toBe("sales.demos.errors.emailNotSent");
    expect(demoError(failed(404, "not_found"), t)).toBe("sales.demos.errors.gone");
  });

  it("lets the form say it was the request that went", () => {
    const gone = failed(404, "not_found");
    expect(demoError(gone, t, "sales.requests.gone")).toBe("sales.requests.gone");
  });

  it("falls back to the usual words", () => {
    expect(demoError(failed(500, "internal_error"), t)).toBe("errors.saveFailed");
  });
});
