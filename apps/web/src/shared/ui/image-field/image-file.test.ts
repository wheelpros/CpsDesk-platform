import { describe, expect, it } from "vitest";
import { imageFileProblem } from "./image-file";

describe("imageFileProblem", () => {
  it("takes a JPG, PNG or WEBP up to 5 MB", () => {
    for (const type of ["image/jpeg", "image/png", "image/webp"]) {
      expect(imageFileProblem({ type, size: 5 * 1024 * 1024 })).toBeNull();
    }
  });

  it("names what's wrong with anything else", () => {
    expect(imageFileProblem({ type: "image/gif", size: 10 })).toBe("shared.image.wrongType");
    expect(imageFileProblem({ type: "image/svg+xml", size: 10 })).toBe("shared.image.wrongType");
    expect(imageFileProblem({ type: "image/png", size: 5 * 1024 * 1024 + 1 })).toBe(
      "shared.image.tooBig",
    );
  });
});
