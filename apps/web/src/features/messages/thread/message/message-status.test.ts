import { describe, expect, it } from "vitest";
import { statusFor } from "./message-status";

describe("statusFor", () => {
  it("follows the other side's marks", () => {
    const theirs = { delivered: 5, read: 3 };
    expect(statusFor(3, theirs)).toBe("read");
    expect(statusFor(4, theirs)).toBe("delivered");
    expect(statusFor(6, theirs)).toBe("sent");
  });
});
