import { hashToken } from "../../core/auth/tokens";
import { clientAuth, pilotScope } from "./policy";
import { hostedProfiles, trustedProfile } from "./profiles/hosted";

// Only these original bindings can use grants without a registration UUID.
// Adding a document to the catalog does not create a static OAuth client.
const legacy = [
  { applicationId: "cpsdesk-chatgpt", clientId: "cpsdesk-chatgpt" },
  { applicationId: "cpsdesk-claude", clientId: "cpsdesk-claude" },
] as const;
type Binding = { applicationId: string; clientId: string };

function staticClient(clientId: string, profile: ReturnType<typeof trustedProfile>) {
  const { applicationId, name, profileVersion, redirectUri } = profile;
  const refresh = true;
  const digest = hashToken(
    JSON.stringify({
      method: "static",
      clientId,
      applicationId,
      redirectUri,
      clientAuth,
      pilotScope,
      refresh,
    }),
  );
  return Object.freeze({
    clientId,
    applicationId,
    registrationId: null,
    refresh,
    name,
    profileVersion,
    digest,
    redirectUris: Object.freeze([redirectUri]),
  });
}

export function createRegistry(inputs: readonly unknown[], bindings: readonly Binding[]) {
  const profiles = Object.freeze(inputs.map(trustedProfile));
  const byId = new Map(profiles.map((profile) => [profile.applicationId, profile]));
  if (byId.size !== profiles.length) throw new Error("Duplicate application ID");
  const documents = new Map(profiles.map((profile) => [profile.documentId, profile]));
  if (documents.size !== profiles.length) throw new Error("Duplicate document ID");
  const callbacks = new Set(profiles.map((profile) => profile.redirectUri));
  if (callbacks.size !== profiles.length || profiles.some((p) => callbacks.has(p.documentId)))
    throw new Error("Ambiguous callback");

  const clientIds = new Set<string>();
  const bound = new Set<string>();
  const clients = Object.freeze(
    bindings.map(({ clientId, applicationId }) => {
      const profile = byId.get(applicationId);
      if (!profile) throw new Error("Unknown application ID");
      if (clientIds.has(clientId)) throw new Error("Duplicate OAuth client ID");
      if (bound.has(applicationId)) throw new Error("Multiple clients for one application");
      if (
        !legacy.some((entry) => entry.applicationId === applicationId) ||
        !/^[A-Za-z0-9_-]{1,128}$/.test(clientId) ||
        (clientId !== applicationId && byId.has(clientId))
      )
        throw new Error("Invalid static binding");
      clientIds.add(clientId);
      bound.add(applicationId);
      return staticClient(clientId, profile);
    }),
  );
  if (legacy.some(({ applicationId }) => !bound.has(applicationId)))
    throw new Error("Missing static registration");

  return Object.freeze({
    applications: Object.freeze(
      profiles.map(({ applicationId: id, name }) => Object.freeze({ id, name })),
    ),
    profiles,
    clients,
    hasApplication: (id: unknown) => typeof id === "string" && byId.has(id),
    applicationName: (id: string) => byId.get(id)?.name ?? id,
    profile: (id: string) => byId.get(id),
    documentProfile: (id: unknown) => (typeof id === "string" ? documents.get(id) : undefined),
    resolveClient: (id: unknown) => clients.find((client) => client.clientId === id),
  });
}

export const registry = createRegistry(hostedProfiles, legacy);
export const appName = registry.applicationName;
