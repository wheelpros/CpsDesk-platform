import { describe, expect, it } from "vitest";
import { photoProblem } from "./photo-file";

describe("photoProblem", () => {
  it("takes a JPG, PNG or WEBP up to 5 MB", () => {
    for (const type of ["image/jpeg", "image/png", "image/webp"]) {
      expect(photoProblem({ type, size: 5 * 1024 * 1024 })).toBeNull();
    }
  });

  it("names what's wrong with anything else", () => {
    expect(photoProblem({ type: "image/gif", size: 10 })).toBe("profile.photo.wrongType");
    expect(photoProblem({ type: "image/svg+xml", size: 10 })).toBe("profile.photo.wrongType");
    expect(photoProblem({ type: "image/png", size: 5 * 1024 * 1024 + 1 })).toBe(
      "profile.photo.tooBig",
    );
  });
});
