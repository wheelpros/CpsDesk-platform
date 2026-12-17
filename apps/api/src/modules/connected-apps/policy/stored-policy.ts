import {
  connectionPolicyUpdate,
  type AccessScope,
  type AllowedApplication,
} from "@cpsdesk/contracts";
import { registry } from "../../oauth/clients";
import { z } from "zod";

const applications = connectionPolicyUpdate.shape.applications.refine((apps) =>
  apps.every((app) => registry.hasApplication(app.id)),
);
/** The first version only named applications, which meant identity alone. */
const namesOnly = z.strictObject({
  version: z.literal(1),
  applications: z
    .array(z.string().transform((id): AllowedApplication => ({ id, access: [] })))
    .pipe(applications),
});
const byArea = z.strictObject({ version: z.literal(2), applications });
const storedApplications = z.discriminatedUnion("version", [namesOnly, byArea]);

export interface PolicyRow {
  revision: number;
  staffEnabled: boolean;
  applications: unknown;
}

export interface CurrentPolicy {
  revision: number;
  /** Applications staff may use right now. Empty when off, missing or unreadable. */
  allowed: string[];
  /** The most each of them may be given. */
  access: ReadonlyMap<string, readonly AccessScope[]>;
}

/** A choice without areas keeps the first format, which the previous release still reads. */
export function applicationsRecord(chosen: AllowedApplication[]) {
  if (chosen.some((app) => app.access.length)) return { version: 2, applications: chosen };
  return { version: 1, applications: chosen.map((app) => app.id) };
}

/** The Director's saved choice, whether or not staff access is on. */
export function selectedApplications(row: PolicyRow | undefined): AllowedApplication[] {
  const stored = storedApplications.safeParse(row?.applications);
  return stored.success ? stored.data.applications : [];
}

export function currentPolicy(row: PolicyRow | undefined): CurrentPolicy {
  const selected = row?.staffEnabled ? selectedApplications(row) : [];
  return {
    revision: row?.revision ?? 0,
    allowed: selected.map((app) => app.id),
    access: new Map(selected.map((app) => [app.id, app.access])),
  };
}
