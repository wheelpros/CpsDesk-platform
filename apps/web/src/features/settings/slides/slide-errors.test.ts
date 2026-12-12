import { MAX_LOGIN_SLIDES } from "@cpsdesk/contracts";
import type { TFunction } from "i18next";
import { describe, expect, it } from "vitest";
import { ApiRequestError } from "@/shared/lib/api";
import { slideErrorMessage } from "./slide-errors";

const t = ((key: string, options?: { count?: number }) =>
  options?.count === undefined ? key : `${key}:${options.count}`) as unknown as TFunction;

describe("slideErrorMessage", () => {
  it("says how many slides a full slideshow holds", () => {
    const full = new ApiRequestError(409, "slides_full", "Full");
    expect(slideErrorMessage(full, t)).toBe(`settings.slides.full:${MAX_LOGIN_SLIDES}`);
  });

  it("names an image that is too big or of the wrong kind", () => {
    expect(slideErrorMessage(new ApiRequestError(413, "too_large", "x"), t)).toBe(
      "settings.slides.imageTooBig",
    );
    expect(slideErrorMessage(new ApiRequestError(415, "unsupported", "x"), t)).toBe(
      "projects.files.imageType",
    );
  });
});
