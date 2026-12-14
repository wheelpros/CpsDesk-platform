import { expect, it } from "vitest";
import { currentPolicy } from "../../../src/modules/connected-apps/policy/stored-policy";

const app = "cpsdesk-claude";
function allowed(applications: string[]) {
  return currentPolicy({
    revision: 1,
    staffEnabled: true,
    applications: { version: 1, applications },
  }).allowed;
}

it("rejects the entire stored selection when any app is invalid", () => {
  expect(allowed([app])).toEqual([app]);
  for (const ids of [[app, app], [app, "unknown"], [app, ""], Array(21).fill(app)]) {
    expect(allowed(ids)).toEqual([]);
  }
});
