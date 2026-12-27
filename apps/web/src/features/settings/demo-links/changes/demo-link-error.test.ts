import type { TFunction } from "i18next";
import { describe, expect, it } from "vitest";
import { ApiRequestError } from "@/shared/lib/api";
import { demoLinkError } from "./demo-link-error";

const t = ((key: string) => key) as unknown as TFunction;
const failed = (status: number, code: string) => new ApiRequestError(status, code, "");

describe("why a demo link couldn't change", () => {
  it("tells a full demo site from a demo that is no longer kept", () => {
    expect(demoLinkError(failed(409, "demo_links_full"), t)).toBe("settings.demoLinks.errors.full");
    expect(demoLinkError(failed(409, "demo_gone"), t)).toBe("settings.demoLinks.errors.gone");
    expect(demoLinkError(failed(404, "not_found"), t)).toBe("settings.demoLinks.errors.gone");
  });

  it("falls back to the usual words", () => {
    expect(demoLinkError(failed(500, "internal_error"), t)).toBe("errors.saveFailed");
  });
});
