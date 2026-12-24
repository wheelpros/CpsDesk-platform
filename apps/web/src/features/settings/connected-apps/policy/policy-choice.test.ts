import { describe, expect, it } from "vitest";
import type { AllowedApplication, ConnectionPolicy } from "@cpsdesk/contracts";
import { formKey, sameChoice, savedChoice } from "./policy-choice";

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

const policy: ConnectionPolicy = {
  revision: 3,
  staffEnabled: true,
  available: [],
  applications: [
    { ...claude, name: "Claude", connections: 0, allowed: true },
    { ...chatgpt, name: "ChatGPT", connections: 0, allowed: false },
  ],
  people: [],
  connections: 0,
};

it("starts from the apps that are allowed now", () => {
  expect(savedChoice(policy)).toEqual([claude]);
});

it("starts the form again when an approval stops counting without a new revision", () => {
  const [app, ...others] = policy.applications;
  const off = { ...app!, allowed: false, access: [] };
  expect(formKey({ ...policy, applications: [off, ...others] })).not.toBe(formKey(policy));
  expect(formKey({ ...policy, connections: 2 })).toBe(formKey(policy));
});
