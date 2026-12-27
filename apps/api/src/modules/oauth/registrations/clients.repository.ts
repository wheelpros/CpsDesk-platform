import { switchedOn } from "../mcp-switches";
import { withPilotTenant } from "../pilot-tenant.repository";
import { Inject, Injectable } from "@nestjs/common";
import {
  and,
  eq,
  isNull,
  oauthClients as clients,
  oauthGrants,
  recordAudit,
  sql,
  type Actor,
  type Db,
  type TenantTx,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { APP_CONFIG, type AppConfig } from "../../../config";
import { documentProfile, snapshot, type ApprovedDocument } from "../cimd/document";
import { acceptsApplication } from "../profiles/hosted";
import { registry } from "../clients";
import { approvedRegistration, isStoredClientId, storedClient } from "./registration";

const system: Actor = { via: "system", userId: null, ipAddress: null, requestId: null };
const identity = (agencyId: string, clientId: string) =>
  and(eq(clients.agencyId, agencyId), eq(clients.clientId, clientId));

type Switches = Pick<AppConfig, "MCP_PILOT" | "MCP_OAUTH_CIMD" | "MCP_GATEWAY">;

function accepts(config: Switches, applicationId: string) {
  return acceptsApplication(applicationId, switchedOn(config, "MCP_GATEWAY"));
}

function fixedClients(config: Switches) {
  return registry.clients.filter((client) => accepts(config, client.applicationId));
}

function enabledDocument(config: Switches, id: unknown) {
  const profile = documentProfile(id);
  return !!(config.MCP_OAUTH_CIMD && profile && accepts(config, profile.applicationId));
}

async function registrationIn(
  tx: TenantTx,
  agencyId: string,
  clientId: string,
  config: Switches,
  lock = false,
) {
  // CIMD validation snapshots must never satisfy the provider's client lookup.
  const query = tx
    .select()
    .from(clients)
    .where(and(identity(agencyId, clientId), eq(clients.method, "dcr")));
  const [row] = await (lock ? query.for("share") : query);
  if (row && accepts(config, row.applicationId)) return storedClient(row);
}

export async function resolveClientIn(
  tx: TenantTx,
  agencyId: string,
  clientId: string,
  config: Switches,
  lock = false,
) {
  const fixed = fixedClients(config).find((client) => client.clientId === clientId);
  if (fixed) return fixed;
  if (enabledDocument(config, clientId)) {
    const query = tx
      .select()
      .from(clients)
      .where(and(identity(agencyId, clientId), eq(clients.method, "cimd")));
    const [row] = await (lock ? query.for("share") : query);
    return row && snapshot(row);
  }
  if (isStoredClientId(clientId)) return registrationIn(tx, agencyId, clientId, config, lock);
}

@Injectable()
export class ClientsRepository {
  constructor(
    @Inject(DB) private readonly db: Db,
    @Inject(APP_CONFIG) private config: AppConfig,
  ) {}

  /** The clients the provider knows without a stored registration. */
  get fixed() {
    return fixedClients(this.config);
  }

  allowsDocument(id: unknown) {
    return enabledDocument(this.config, id);
  }

  async resolveClient(agencyId: string, id: unknown) {
    if (typeof id === "string" && this.allowsDocument(id)) {
      return withPilotTenant(this.db, agencyId, (tx) =>
        resolveClientIn(tx, agencyId, id, this.config),
      );
    }
    return this.fixed.find((client) => client.clientId === id) ?? this.find(agencyId, id);
  }

  async documentState(agencyId: string, id: string) {
    if (!this.allowsDocument(id)) throw new Error("CIMD disabled");
    return withPilotTenant(this.db, agencyId, async (tx) => {
      const [row] = await tx.select().from(clients).where(identity(agencyId, id));
      if (!row) return;
      const active = snapshot(row);
      if (!active) throw new Error("Inactive registration");
      return active;
    });
  }

  find(agencyId: string, id: unknown) {
    if (!isStoredClientId(id)) return;
    return withPilotTenant(this.db, agencyId, (tx) =>
      registrationIn(tx, agencyId, id, this.config),
    );
  }

  async upsert(agencyId: string, id: string, payload: unknown) {
    const approved = approvedRegistration(id, payload);
    if (!approved) throw new Error("Invalid OAuth client");
    return this.persist(agencyId, approved);
  }

  async persist(
    agencyId: string,
    approved: ApprovedDocument | NonNullable<ReturnType<typeof approvedRegistration>>,
  ) {
    const id = approved.clientId;
    if (approved.method === "cimd" && !this.allowsDocument(id)) throw new Error("CIMD disabled");
    await withPilotTenant(this.db, agencyId, async (tx) => {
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
    const method = documentProfile(id) ? "cimd" : "dcr";
    if (method === "dcr" && !isStoredClientId(id)) return;
    await withPilotTenant(this.db, agencyId, async (tx) => {
      const revoke = status === "revoked";
      const [client] = await tx
        .update(clients)
        .set({ status, revokedAt: revoke ? sql`clock_timestamp()` : null })
        .where(
          and(
            identity(agencyId, id),
            eq(clients.method, method),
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
