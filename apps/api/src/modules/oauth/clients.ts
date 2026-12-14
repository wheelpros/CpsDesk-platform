type Application = { id: string; name: string };
type Registration = {
  clientId: string;
  applicationId: string;
  redirectUris: readonly string[];
};

// A null registration identifies only the original one-to-one static mapping.
// Other clients on that profile must carry a concrete registration UUID.
export function createStaticRegistry(
  profiles: readonly Application[],
  registrations: readonly Registration[],
) {
  const applications = Object.freeze(profiles.map((profile) => Object.freeze({ ...profile })));
  const byId = new Map(applications.map((app) => [app.id, app]));
  if (byId.size !== applications.length) throw new Error("Duplicate application ID");

  const clientIds = new Set<string>();
  const bound = new Set<string>();
  const clients = Object.freeze(
    registrations.map(({ clientId, applicationId, redirectUris }) => {
      const application = byId.get(applicationId);
      if (!application) throw new Error("Unknown application ID");
      if (clientIds.has(clientId)) throw new Error("Duplicate OAuth client ID");
      if (bound.has(applicationId)) throw new Error("Multiple clients for one application");
      clientIds.add(clientId);
      bound.add(applicationId);
      return Object.freeze({
        clientId,
        applicationId,
        registrationId: null,
        refresh: true,
        name: application.name,
        redirectUris: Object.freeze([...redirectUris]),
      });
    }),
  );
  if (bound.size !== applications.length) throw new Error("Missing static registration");

  return {
    applications,
    clients,
    hasApplication: (id: unknown) => typeof id === "string" && byId.has(id),
    applicationName: (id: string) => byId.get(id)?.name ?? id,
    resolveClient: (id: unknown) => clients.find((client) => client.clientId === id),
  };
}

export const registry = createStaticRegistry(
  [
    { id: "cpsdesk-chatgpt", name: "ChatGPT" },
    { id: "cpsdesk-claude", name: "Claude" },
  ],
  [
    {
      clientId: "cpsdesk-chatgpt",
      applicationId: "cpsdesk-chatgpt",
      redirectUris: ["https://chatgpt.com/connector_platform_oauth_redirect"],
    },
    {
      clientId: "cpsdesk-claude",
      applicationId: "cpsdesk-claude",
      redirectUris: ["https://claude.ai/api/mcp/auth_callback"],
    },
  ],
);
export const appName = registry.applicationName;
