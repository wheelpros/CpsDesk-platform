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

it("binds even identity-only client approvals to a company and rejects mixed audiences", () => {
  const clientAccountId = "fc946717-748f-4753-8f31-e4d95a9da1b4";
  const client = consentRecord({}, clientAccountId);
  expect(client).toEqual({ version: 3, clientAccountId, approved: {} });
  const approved = { "my_forms:read": [], "my_forms:write": [] } as const;
  expect(approvedAccess(consentRecord(approved, clientAccountId))).toEqual(approved);
  for (const invalid of [
    { version: 2, approved },
    { version: 3, approved },
    { ...client, approved: { "my_messages:read": ["role.director"] } },
    { ...client, approved: { ...approved, "projects:read": [] } },
  ]) {
    expect(storedConsent.safeParse(invalid).success).toBe(false);
  }
});
