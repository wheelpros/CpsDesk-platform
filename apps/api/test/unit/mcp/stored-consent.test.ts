import { expect, it } from "vitest";
import {
  approvedAccess,
  consentRecord,
  storedConsent,
} from "../../../src/modules/connected-apps/grants/stored-consent";

const identity = { version: 1, approved: { whoami: [] } };

it("reads a first-version approval as identity and nothing else", () => {
  expect(approvedAccess(storedConsent.parse(identity))).toEqual({});
  expect(consentRecord({})).toEqual(identity);
});

it("keeps the areas and the permissions approved with them", () => {
  const approved = { "clients:read": ["clients.view_all"], "work:read": [] } as const;
  const record = consentRecord(approved);
  expect(record).toEqual({ version: 2, approved });
  expect(approvedAccess(storedConsent.parse(record))).toEqual(approved);
});

it.each([
  null,
  { version: 3, approved: identity.approved },
  { version: 1, approved: {} },
  { version: 1, approved: { whoami: ["clients.view_all"] } },
  { version: 1, approved: { whoami: [], "clients:read": [] } },
  { version: 2, approved: {} },
  { version: 2, approved: { whoami: [] } },
  { version: 2, approved: { "clients:delete": [] } },
  { version: 2, approved: { "clients:read": ["everything"] } },
])("refuses %o", (invalid) => {
  expect(storedConsent.safeParse(invalid).success).toBe(false);
});
