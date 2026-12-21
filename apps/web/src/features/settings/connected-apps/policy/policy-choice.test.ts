import { describe, expect, it } from "vitest";
import type { AllowedApplication } from "@cpsdesk/contracts";
import { initialChoice, sameChoice, sharedChoice } from "./policy-choice";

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

it.each(["directOnly", "directoryOnly", "different"] as const)(
  "keeps a %s policy until the Director explicitly selects both methods",
  (mode) => {
    const app = {
      ...claude,
      name: "Claude",
      connections: 1,
      allowed: true,
      directory: { id: "gateway-claude", mode },
    };
    const initial = initialChoice(app);
    expect(initial).toEqual({ id: app.id, access: [], methods: "preserve" });
    const both = sharedChoice(app);
    expect(both).toEqual({ ...claude, methods: "both" });
    expect(sameChoice([initial], [{ ...both, access: [] }])).toBe(false);
    expect(sameChoice([initial], [initialChoice(app)])).toBe(true);
  },
);

it("only opts a new choice into both methods when the directory is available", () => {
  const app = { ...chatgpt, name: "ChatGPT", connections: 0, allowed: false };
  expect(initialChoice(app)).toEqual(chatgpt);
  expect(initialChoice({ ...app, directory: { id: "gateway-chatgpt", mode: "shared" } })).toEqual({
    ...chatgpt,
    methods: "both",
  });
});
