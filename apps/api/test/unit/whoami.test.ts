import { whoamiInput, whoamiOutput } from "@cpsdesk/contracts";
import { expect, it } from "vitest";

it("allows no caller-selected identity or extra account fields", () => {
  const identity = { agency: "Acme", displayName: "Sam", capabilities: ["whoami"] };
  expect(whoamiOutput.parse(identity)).toEqual(identity);
  expect(whoamiInput.safeParse({ agency: "beta" }).success).toBe(false);
  expect(whoamiOutput.safeParse({ ...identity, email: "sam@example.test" }).success).toBe(false);
  expect(whoamiOutput.safeParse({ ...identity, capabilities: ["write"] }).success).toBe(false);
});
