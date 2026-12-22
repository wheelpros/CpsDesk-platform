import { describe, expect, it } from "vitest";
import type { AllowedApplication, ConnectionPolicy } from "@cpsdesk/contracts";
import {
  areasOf,
  formKey,
  initialChoice,
  sameChoice,
  sharedChoice,
  withAreas,
} from "./policy-choice";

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

it("edits one approved method and drops the edit when the saved areas return", () => {
  const app = {
    ...claude,
    name: "Claude",
    connections: 1,
    allowed: true,
    directory: { id: "gateway-claude", mode: "directOnly" as const },
  };
  const initial = initialChoice(app);
  expect(areasOf(app, initial)).toEqual(claude.access);
  const edited = withAreas(app, initial, ["clients:read"]);
  expect(edited).toEqual({ id: app.id, access: ["clients:read"], methods: "single" });
  expect(areasOf(app, edited)).toEqual(["clients:read"]);
  expect(withAreas(app, edited, claude.access.toReversed())).toEqual(initial);
  expect(withAreas(app, sharedChoice(app), [])).toEqual({
    id: app.id,
    access: [],
    methods: "both",
  });
});

it("starts the form again when the gateway is switched without a new revision", () => {
  const app = { ...claude, name: "Claude", connections: 0, allowed: true };
  const policy: ConnectionPolicy = {
    revision: 3,
    staffEnabled: true,
    available: [],
    applications: [app],
    people: [],
    connections: 0,
  };
  const switched: ConnectionPolicy = {
    ...policy,
    applications: [{ ...app, directory: { id: "gateway-claude", mode: "directOnly" } }],
  };
  expect(formKey(switched)).not.toBe(formKey(policy));
  expect(formKey({ ...policy, connections: 2 })).toBe(formKey(policy));
});

it("only opts a new choice into both methods when the directory is available", () => {
  const app = { ...chatgpt, name: "ChatGPT", connections: 0, allowed: false };
  expect(initialChoice(app)).toEqual(chatgpt);
  expect(initialChoice({ ...app, directory: { id: "gateway-chatgpt", mode: "shared" } })).toEqual({
    ...chatgpt,
    methods: "both",
  });
});
