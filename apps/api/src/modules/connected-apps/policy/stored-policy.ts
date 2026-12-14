import { connectionPolicyUpdate } from "@cpsdesk/contracts";
import { registry } from "../../oauth/clients";
import { z } from "zod";

// Later per-operation limits are a new version; this one only names applications.
export const storedApplications = z.strictObject({
  version: z.literal(1),
  applications: connectionPolicyUpdate.shape.applications.refine((ids) =>
    ids.every(registry.hasApplication),
  ),
});

export interface PolicyRow {
  revision: number;
  staffEnabled: boolean;
  applications: unknown;
}

export interface CurrentPolicy {
  revision: number;
  /** Applications staff may use right now. Empty when off, missing or unreadable. */
  allowed: string[];
}

/** The Director's saved choice, whether or not staff access is on. */
export function selectedApplications(row: PolicyRow | undefined) {
  const stored = storedApplications.safeParse(row?.applications);
  return stored.success ? stored.data.applications : [];
}

export function currentPolicy(row: PolicyRow | undefined): CurrentPolicy {
  const allowed = row?.staffEnabled ? selectedApplications(row) : [];
  return { revision: row?.revision ?? 0, allowed };
}
