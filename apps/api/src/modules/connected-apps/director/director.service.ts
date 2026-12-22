import { BadRequestException, ConflictException, Injectable } from "@nestjs/common";
import type {
  BulkDisconnect,
  ConnectionPolicy,
  ConnectionPolicyUpdate,
  RegistrationStatus,
  StaffConnectionPage,
  StaffConnectionQuery,
} from "@cpsdesk/contracts";
import type { Actor } from "@cpsdesk/db";
import { isUuid, notFound } from "../../../core/http/not-found";
import { pageFrom } from "../../../core/http/paging";
import { snapshot } from "../../oauth/cimd/document";
import { OAuthService } from "../../oauth/oauth.service";
import { isGateway } from "../../oauth/profiles/hosted";
import { registry } from "../../oauth/clients";
import { AccessCatalog } from "../../oauth/access-catalog";
import { toConnection } from "../grants/connection-view";
import { OverviewRepository } from "./overview.repository";
import { methodIds, platformChoice, platforms } from "./platforms";
import { PolicyChangesRepository } from "./policy-changes.repository";

const stale = () => new ConflictException("These settings changed. Reload and try again");

@Injectable()
export class DirectorService {
  constructor(
    private readonly views: OverviewRepository,
    private readonly changes: PolicyChangesRepository,
    private readonly oauth: OAuthService,
    private readonly catalog: AccessCatalog,
  ) {}

  private visible(id: string) {
    return !isGateway(id) || this.oauth.gatewayEnabled;
  }

  async policy(agencyId: string): Promise<ConnectionPolicy> {
    const { revision, staffEnabled, clientsEnabled, selected, applications, people } =
      await this.views.overview(agencyId);
    const connections = new Map(applications.map((app) => [app.id, app.connections]));
    return {
      revision,
      staffEnabled,
      ...(this.catalog.clientsEnabled && { clientsEnabled }),
      available: [...this.catalog.released],
      applications: platforms.map(({ id, name }) => {
        const choice = platformChoice(id, selected, this.oauth.gatewayEnabled);
        return {
          id,
          name,
          ...choice,
          access: this.catalog.within(choice.access),
          connections: methodIds(id).reduce((total, key) => total + (connections.get(key) ?? 0), 0),
        };
      }),
      people,
      connections: applications.reduce((sum, app) => sum + app.connections, 0),
    };
  }

  // No network lookup, cache refresh, registration writes or exposure of provider metadata.
  async registrationStatus(agencyId: string): Promise<RegistrationStatus> {
    const profiles = registry.profiles.filter((p) => this.visible(p.applicationId));
    const rows = await this.views.hostedRegistrations(
      agencyId,
      profiles.map((p) => p.documentId),
    );
    const byDocument = new Map(rows.map((row) => [row.clientId, row]));
    return {
      enabled: this.oauth.cimdEnabled,
      applications: profiles.map(({ applicationId, documentId }) => {
        const row = byDocument.get(documentId);
        if (!row) return { applicationId, status: "unregistered" };
        if (row.applicationId !== applicationId) return { applicationId, status: "invalid" };
        if (row.status === "revoked" || row.status === "suspended")
          return { applicationId, status: row.status };
        return { applicationId, status: snapshot(row) ? "active" : "invalid" };
      }),
    };
  }

  async save(agencyId: string, update: ConnectionPolicyUpdate, actor: Actor) {
    if (update.clientsEnabled && !this.catalog.clientsEnabled)
      throw new BadRequestException("Client access unavailable");
    for (const { id, access, methods } of update.applications) {
      if (!platforms.some((app) => app.id === id))
        throw new BadRequestException("applications: Unknown application");
      if (methods === "preserve" && access.length)
        throw new BadRequestException("applications: Cannot edit separate approvals");
      if (this.catalog.within(access).length !== access.length)
        throw new BadRequestException("applications: Unknown access");
    }
    const saved = await this.changes.save(agencyId, update, actor, this.oauth.gatewayEnabled);
    if (saved === "stale") throw stale();
    return { policy: await this.policy(agencyId), ...saved };
  }

  async connections(agencyId: string, query: StaffConnectionQuery): Promise<StaffConnectionPage> {
    const { rows, total, access } = await this.views.page(agencyId, query);
    const items = rows.map(({ person, ...row }) => ({
      ...toConnection(row, this.catalog.within(access.get(row.applicationId) ?? [])),
      person,
    }));
    return pageFrom(items, total, query.page);
  }

  async disconnect(agencyId: string, id: string, actor: Actor) {
    if (!isUuid(id) || !(await this.changes.disconnectOne(agencyId, id, actor))) throw notFound();
  }

  async disconnectMany(agencyId: string, target: BulkDisconnect, actor: Actor) {
    if (
      target.target === "application" &&
      !platforms.some((app) => app.id === target.applicationId)
    )
      throw notFound();
    const result = await this.changes.disconnectMany(agencyId, target, actor);
    if (result === "missing") throw notFound();
    if (result === "stale") throw stale();
    return result;
  }
}
