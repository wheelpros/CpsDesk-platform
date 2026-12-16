import { appName } from "../../oauth/clients";
import { lifetimeSeconds, pilotScope } from "../../oauth/policy";
import { pilotConsent } from "./pilot-consent";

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

/** What the browser may know about a connection: never the consent record itself. */
export function toConnection({
  id,
  applicationId,
  createdAt,
  lastUsedAt,
  expiresAt,
  consent,
}: ConnectionRow) {
  pilotConsent.parse(consent);
  return {
    id,
    applicationId,
    applicationName: appName(applicationId),
    capabilities: [pilotScope] as [typeof pilotScope],
    lastUsedAt: lastUsedAt?.toISOString() ?? null,
    connectedAt: createdAt.toISOString(),
    expiresAt: stopsWorkingAt(createdAt, expiresAt).toISOString(),
  };
}
