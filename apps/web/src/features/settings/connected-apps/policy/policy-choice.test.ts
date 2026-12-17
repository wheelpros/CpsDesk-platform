import { describe, expect, it } from "vitest";
import type { AllowedApplication } from "@cpsdesk/contracts";
import { sameChoice } from "./policy-choice";

const claude: AllowedApplication = { id: "claude", access: ["clients:read", "projects:read"] };
const chatgpt: AllowedApplication = { id: "chatgpt", access: [] };

describe("whether the Director changed anything", () => {
  it("ignores the order apps and areas were switched on in", () => {
    const reordered: AllowedApplication = {
      id: "claude",
      access: ["projects:read", "clients:read"],
    };
    expect(sameChoice([claude, chatgpt], [chatgpt, reordered])).toBe(true);
  });

  it("notices a changed area, a moved area and a removed app", () => {
    expect(sameChoice([claude], [{ ...claude, access: ["clients:read"] }])).toBe(false);
    expect(
      sameChoice(
        [claude, chatgpt],
        [
          { ...claude, access: ["clients:read"] },
          { ...chatgpt, access: ["projects:read"] },
        ],
      ),
    ).toBe(false);
    expect(sameChoice([claude, chatgpt], [claude])).toBe(false);
  });
});
