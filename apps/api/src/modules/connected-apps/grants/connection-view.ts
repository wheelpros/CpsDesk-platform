import { appName } from "../../oauth/clients";
import { pilotScope } from "../../oauth/policy";
import { pilotConsent } from "./pilot-consent";

export interface ConnectionRow {
  id: string;
  applicationId: string;
  createdAt: Date;
  lastUsedAt: Date | null;
  expiresAt: Date;
  consent: unknown;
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
    expiresAt: expiresAt.toISOString(),
  };
}
