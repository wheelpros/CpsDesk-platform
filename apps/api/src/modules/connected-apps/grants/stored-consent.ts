import { z } from "zod";
import { accessScope } from "@cpsdesk/contracts";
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
    .partialRecord(accessScope, z.array(z.enum([...PERMISSION_KEYS, ...roleMarkers])))
    .refine((approved) => Object.keys(approved).length > 0),
});

export const storedConsent = z.discriminatedUnion("version", [identityOnly, byArea]);
export type StoredConsent = z.infer<typeof storedConsent>;

/** Identity-only approvals keep the first format, which the previous release still reads. */
export function consentRecord(approved: AccessCeiling): StoredConsent {
  if (!Object.keys(approved).length) return { version: 1, approved: { [pilotScope]: [] } };
  return byArea.parse({ version: 2, approved });
}

export function approvedAccess(consent: StoredConsent): AccessCeiling {
  return consent.version === 1 ? {} : consent.approved;
}
