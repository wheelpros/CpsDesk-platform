import { expect, it } from "vitest";
import type { AllowedApplication } from "@cpsdesk/contracts";
import {
  applicationsRecord,
  currentPolicy,
} from "../../../src/modules/connected-apps/policy/stored-policy";

const app = "cpsdesk-claude";
const policy = (applications: unknown, staffEnabled = true) =>
  currentPolicy({ revision: 1, staffEnabled, applications });
const named = (applications: string[]) => policy({ version: 1, applications }).allowed;

it("rejects the entire stored selection when any app is invalid", () => {
  expect(named([app])).toEqual([app]);
  for (const ids of [[app, app], [app, "unknown"], [app, ""], Array(21).fill(app)]) {
    expect(named(ids)).toEqual([]);
  }
});

it("reads a first-version choice as identity only", () => {
  expect(policy({ version: 1, applications: [app] }).access.get(app)).toEqual([]);
});

it("keeps each app's areas and closes them all while staff access is off", () => {
  const chosen: AllowedApplication[] = [
    { id: app, access: ["clients:read"] },
    { id: "cpsdesk-chatgpt", access: [] },
  ];
  const record = applicationsRecord(chosen);
  expect(record.version).toBe(2);
  expect([...policy(record).access]).toEqual([
    [app, ["clients:read"]],
    ["cpsdesk-chatgpt", []],
  ]);
  expect(policy(record, false)).toMatchObject({ allowed: [], access: new Map() });
  const unknown = { version: 2, applications: [{ id: app, access: ["clients:delete"] }] };
  expect(policy(unknown).allowed).toEqual([]);
});

it("keeps the first format for a choice without areas", () => {
  expect(applicationsRecord([{ id: app, access: [] }])).toEqual({
    version: 1,
    applications: [app],
  });
});
