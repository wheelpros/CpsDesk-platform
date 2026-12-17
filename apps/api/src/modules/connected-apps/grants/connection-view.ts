import type { AccessScope, Capabilities } from "@cpsdesk/contracts";
import { appName } from "../../oauth/clients";
import { lifetimeSeconds, pilotScope } from "../../oauth/policy";
import { approvedAccess, storedConsent } from "./stored-consent";

export interface ConnectionRow {
  id: string;
  applicationId: string;
  createdAt: Date;
  lastUsedAt: Date | null;
  expiresAt: Date;
  consent: unknown;
}

/** The provider drops its side of a connection before the approval itself runs out. */
function stopsWorkingAt(createdAt: Date, expiresAt: Date) {
  return new Date(
    Math.min(expiresAt.getTime(), createdAt.getTime() + lifetimeSeconds.Grant * 1000),
  );
}

/**
 * What the browser may know about a connection: never the consent record itself.
 * `allowed` is what the Director still lets its app have.
 */
export function toConnection(
  { id, applicationId, createdAt, lastUsedAt, expiresAt, consent }: ConnectionRow,
  allowed: readonly AccessScope[],
) {
  const approved = approvedAccess(storedConsent.parse(consent));
  const capabilities: Capabilities = [pilotScope, ...allowed.filter((scope) => approved[scope])];
  return {
    id,
    applicationId,
    applicationName: appName(applicationId),
    capabilities,
    lastUsedAt: lastUsedAt?.toISOString() ?? null,
    connectedAt: createdAt.toISOString(),
    expiresAt: stopsWorkingAt(createdAt, expiresAt).toISOString(),
  };
}
