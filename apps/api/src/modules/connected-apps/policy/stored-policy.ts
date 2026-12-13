import { z } from "zod";

// Later per-operation limits are a new version; this one only names applications.
export const storedApplications = z.strictObject({
  version: z.literal(1),
  applications: z.array(z.string()),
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

export function currentPolicy(row: PolicyRow | undefined): CurrentPolicy {
  const stored = storedApplications.safeParse(row?.applications);
  const allowed = row?.staffEnabled && stored.success ? stored.data.applications : [];
  return { revision: row?.revision ?? 0, allowed };
}
