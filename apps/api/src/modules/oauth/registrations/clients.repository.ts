import { Inject, Injectable } from "@nestjs/common";
import {
  and,
  eq,
  isNull,
  oauthClients as clients,
  oauthGrants,
  recordAudit,
  sql,
  withTenant,
  type Actor,
  type Db,
  type TenantTx,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { registry } from "../clients";
import { approvedRegistration, isStoredClientId, storedClient } from "./registration";

const system: Actor = { via: "system", userId: null, ipAddress: null, requestId: null };
const identity = (agencyId: string, clientId: string) =>
  and(eq(clients.agencyId, agencyId), eq(clients.clientId, clientId));

async function registrationIn(tx: TenantTx, agencyId: string, clientId: string, lock = false) {
  // CIMD validation snapshots must never satisfy the provider's client lookup.
  const query = tx
    .select()
    .from(clients)
    .where(and(identity(agencyId, clientId), eq(clients.method, "dcr")));
  const [row] = await (lock ? query.for("share") : query);
  return row && storedClient(row);
}

export async function resolveClientIn(
  tx: TenantTx,
  agencyId: string,
  clientId: string,
  lock = false,
) {
  const fixed = registry.resolveClient(clientId);
  if (fixed) return fixed;
  if (isStoredClientId(clientId)) return registrationIn(tx, agencyId, clientId, lock);
}

@Injectable()
export class ClientsRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async resolveClient(agencyId: string, id: unknown) {
    return registry.resolveClient(id) ?? this.find(agencyId, id);
  }

  find(agencyId: string, id: unknown) {
    if (!isStoredClientId(id)) return;
    return withTenant(this.db, agencyId, (tx) => registrationIn(tx, agencyId, id));
  }

  async upsert(agencyId: string, id: string, payload: unknown) {
    const approved = approvedRegistration(id, payload);
    if (!approved) throw new Error("Invalid OAuth client");
    await withTenant(this.db, agencyId, async (tx) => {
      const [created] = await tx
        .insert(clients)
        .values({ agencyId, ...approved })
        .onConflictDoNothing({ target: [clients.agencyId, clients.clientId] })
        .returning({ id: clients.id });
      if (!created) {
        // Concurrent identical deliveries are safe. Never replace or resurrect an identity.
        const [same] = await tx
          .update(clients)
          .set({ validatedAt: sql`greatest(clock_timestamp(), ${clients.validatedAt})` })
          .where(
            and(
              identity(agencyId, id),
              eq(clients.digest, approved.digest),
              eq(clients.status, "active"),
              eq(clients.method, approved.method),
            ),
          )
          .returning({ id: clients.id });
        if (!same) throw new Error("OAuth client unavailable");
        return;
      }
      await recordAudit(tx, agencyId, system, {
        action: "connected_app.client_registered",
        targetType: "oauth_client",
        targetId: created.id,
        label: approved.label,
        clientAccountId: null,
        after: { method: approved.method },
      });
    });
  }

  async deactivate(agencyId: string, id: string, status: "suspended" | "revoked", actor = system) {
    if (!isStoredClientId(id)) return;
    await withTenant(this.db, agencyId, async (tx) => {
      const revoke = status === "revoked";
      const [client] = await tx
        .update(clients)
        .set({ status, revokedAt: revoke ? sql`clock_timestamp()` : null })
        .where(
          and(
            identity(agencyId, id),
            eq(clients.method, "dcr"),
            revoke ? isNull(clients.revokedAt) : eq(clients.status, "active"),
          ),
        )
        .returning({ id: clients.id, label: clients.label, method: clients.method });
      if (!client) return;
      const revoked = await tx
        .update(oauthGrants)
        .set({ revokedAt: sql`clock_timestamp()` })
        .where(
          and(
            eq(oauthGrants.agencyId, agencyId),
            eq(oauthGrants.registrationId, client.id),
            isNull(oauthGrants.revokedAt),
          ),
        );
      await recordAudit(tx, agencyId, actor, {
        action: revoke ? "connected_app.client_revoked" : "connected_app.client_suspended",
        targetType: "oauth_client",
        targetId: client.id,
        label: client.label,
        clientAccountId: null,
        after: { method: client.method, disconnected: revoked.rowCount },
      });
    });
  }
}
