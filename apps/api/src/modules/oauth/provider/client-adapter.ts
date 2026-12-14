import type { Adapter } from "oidc-provider" with { "resolution-mode": "import" };
import type { ClientsRepository } from "../registrations/clients.repository";
import { providerMetadata } from "./provider-config";

async function unsupported(): Promise<never> {
  throw new Error("Unsupported OAuth client operation");
}

// Client records have no TTL. Grant families and single-use credentials stay in Redis.
export function clientAdapter(agencyId: string, clients: ClientsRepository): Adapter {
  return {
    upsert: (id, payload) => clients.upsert(agencyId, id, payload),
    async find(id) {
      const client = await clients.find(agencyId, id);
      return client && providerMetadata(client);
    },
    destroy: (id) => clients.deactivate(agencyId, id, "revoked"),
    consume: unsupported,
    revokeByGrantId: unsupported,
    findByUid: unsupported,
    findByUserCode: unsupported,
  };
}
