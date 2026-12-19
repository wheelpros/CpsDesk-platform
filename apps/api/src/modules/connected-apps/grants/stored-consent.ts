import { z } from "zod";
import { STAFF_ACCESS, CLIENT_SCOPES } from "@cpsdesk/contracts";
import { PERMISSION_KEYS } from "@cpsdesk/permissions";
import { pilotScope } from "../../oauth/policy";
import { roleMarkers, type AccessCeiling } from "../access/staff-policy";

// A first-version approval covers identity only. Wider access is never inferred from it.
const identityOnly = z.strictObject({
  version: z.literal(1),
  approved: z.strictObject({ [pilotScope]: z.tuple([]) }),
});
const byArea = z.strictObject({
  version: z.literal(2),
  approved: z
    .partialRecord(z.enum(STAFF_ACCESS), z.array(z.enum([...PERMISSION_KEYS, ...roleMarkers])))
    .refine((approved) => Object.keys(approved).length > 0),
});

const clientConsent = z.strictObject({
  version: z.literal(3),
  clientAccountId: z.uuid(),
  approved: z.partialRecord(z.enum(CLIENT_SCOPES), z.tuple([])),
});
export const storedConsent = z.discriminatedUnion("version", [identityOnly, byArea, clientConsent]);
export type StoredConsent = z.infer<typeof storedConsent>;

/** Identity-only approvals keep the first format, which the previous release still reads. */
export function consentRecord(approved: AccessCeiling, clientAccountId?: string): StoredConsent {
  if (clientAccountId) return clientConsent.parse({ version: 3, clientAccountId, approved });
  if (!Object.keys(approved).length) return { version: 1, approved: { [pilotScope]: [] } };
  return byArea.parse({ version: 2, approved });
}

export function approvedAccess(consent: StoredConsent): AccessCeiling {
  return consent.version === 1 ? {} : consent.approved;
}
