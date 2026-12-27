import {
  allowedApplications,
  isClientScope,
  type AccessScope,
  type AllowedApplication,
} from "@cpsdesk/contracts";
import { registry } from "../../oauth/clients";
import { acceptsApplication } from "../../oauth/profiles/hosted";
import { z } from "zod";

const applications = allowedApplications.refine((apps) =>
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
const withClients = byArea.extend({ version: z.literal(3), clientsEnabled: z.boolean() });
const storedApplications = z.discriminatedUnion("version", [namesOnly, byArea, withClients]);
export function clientsEnabled(row?: PolicyRow) {
  return withClients.safeParse(row?.applications).data?.clientsEnabled === true;
}
export type Audience = "staff" | "client" | "all";

export interface PolicyRow {
  revision: number;
  staffEnabled: boolean;
  applications: unknown;
}

export interface CurrentPolicy {
  revision: number;
  /** Applications this audience may use right now. Empty when off, missing or unreadable. */
  allowed: string[];
  /** The most each of them may be given. */
  access: ReadonlyMap<string, readonly AccessScope[]>;
}

/** A choice without areas keeps the first format, which the previous release still reads. */
export function applicationsRecord(chosen: AllowedApplication[], clients = false) {
  if (clients || chosen.some((app) => app.access.some(isClientScope)))
    return { version: 3, clientsEnabled: clients, applications: chosen };
  if (chosen.some((app) => app.access.length)) return { version: 2, applications: chosen };
  return { version: 1, applications: chosen.map((app) => app.id) };
}

/** The Director's saved choice, regardless of which groups have access. */
export function selectedApplications(row: PolicyRow | undefined): AllowedApplication[] {
  const stored = storedApplications.safeParse(row?.applications);
  return stored.success ? stored.data.applications : [];
}

export function currentPolicy(
  row: PolicyRow | undefined,
  audience: Audience = "staff",
): CurrentPolicy {
  const enabled =
    (audience !== "client" && row?.staffEnabled) || (audience !== "staff" && clientsEnabled(row));
  const selected = enabled ? selectedApplications(row) : [];
  return {
    revision: row?.revision ?? 0,
    allowed: selected.map((app) => app.id),
    access: new Map(
      selected.map((app) => [
        app.id,
        app.access.filter(
          (scope) => audience === "all" || isClientScope(scope) === (audience === "client"),
        ),
      ]),
    ),
  };
}

/** The same policy without approvals for applications this deployment refuses to connect. */
export function acceptedPolicy(
  row: PolicyRow | undefined,
  gatewayEnabled: boolean,
  audience?: Audience,
): CurrentPolicy {
  const policy = currentPolicy(row, audience);
  return {
    ...policy,
    allowed: policy.allowed.filter((id) => acceptsApplication(id, gatewayEnabled)),
  };
}
