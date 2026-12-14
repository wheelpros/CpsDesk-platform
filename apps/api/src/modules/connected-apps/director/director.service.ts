import { BadRequestException, ConflictException, Injectable } from "@nestjs/common";
import type {
  BulkDisconnect,
  ConnectionPolicy,
  ConnectionPolicyUpdate,
  StaffConnectionPage,
  StaffConnectionQuery,
} from "@cpsdesk/contracts";
import type { Actor } from "@cpsdesk/db";
import { isUuid, notFound } from "../../../core/http/not-found";
import { pageFrom } from "../../../core/http/paging";
import { registry } from "../../oauth/clients";
import { pilotScope } from "../../oauth/policy";
import { toConnection } from "../grants/connection-view";
import { OverviewRepository } from "./overview.repository";
import { PolicyChangesRepository } from "./policy-changes.repository";

const stale = () => new ConflictException("These settings changed. Reload and try again");

@Injectable()
export class DirectorService {
  constructor(
    private readonly views: OverviewRepository,
    private readonly changes: PolicyChangesRepository,
  ) {}

  async policy(agencyId: string): Promise<ConnectionPolicy> {
    const { revision, staffEnabled, selected, applications, people } =
      await this.views.overview(agencyId);
    const connections = new Map(applications.map((app) => [app.id, app.connections]));
    return {
      revision,
      staffEnabled,
      applications: registry.applications.map(({ id, name }) => ({
        id,
        name,
        capabilities: [pilotScope],
        allowed: selected.includes(id),
        connections: connections.get(id) ?? 0,
      })),
      people,
      connections: applications.reduce((sum, app) => sum + app.connections, 0),
    };
  }

  async save(agencyId: string, update: ConnectionPolicyUpdate, actor: Actor) {
    if (!update.applications.every(registry.hasApplication))
      throw new BadRequestException("applications: Unknown application");
    const saved = await this.changes.save(agencyId, update, actor);
    if (saved === "stale") throw stale();
    return { policy: await this.policy(agencyId), ...saved };
  }

  async connections(agencyId: string, query: StaffConnectionQuery): Promise<StaffConnectionPage> {
    const { rows, total } = await this.views.page(agencyId, query);
    const items = rows.map(({ person, ...row }) => ({ ...toConnection(row), person }));
    return pageFrom(items, total, query.page);
  }

  async disconnect(agencyId: string, id: string, actor: Actor) {
    if (!isUuid(id) || !(await this.changes.disconnectOne(agencyId, id, actor))) throw notFound();
  }

  async disconnectMany(agencyId: string, target: BulkDisconnect, actor: Actor) {
    if (target.target === "application" && !registry.hasApplication(target.applicationId))
      throw notFound();
    const result = await this.changes.disconnectMany(agencyId, target, actor);
    if (result === "missing") throw notFound();
    if (result === "stale") throw stale();
    return result;
  }
}
