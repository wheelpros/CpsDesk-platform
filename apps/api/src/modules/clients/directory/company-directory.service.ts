import { ForbiddenException, Injectable } from "@nestjs/common";
import type { Permission } from "@cpsdesk/permissions";
import { isUuid, notFound } from "../../../core/http/not-found";
import { pageFrom, type PageRequest } from "../../../core/http/paging";
import { staffReads } from "../../../core/permissions/staff-reads";
import { ClientDetailsRepository } from "../details/client-details.repository";
import { CompanyDirectoryRepository } from "./company-directory.repository";

interface DirectoryViewer {
  kind: "staff";
  id: string;
  holds: ReadonlySet<Permission>;
}

function scopeOf(viewer: DirectoryViewer) {
  if (!viewer.holds.has(staffReads.clients)) throw new ForbiddenException();
  return { viewerId: viewer.id, seesAll: viewer.holds.has("clients.view_all") };
}

@Injectable()
export class CompanyDirectoryService {
  constructor(
    private readonly companies: CompanyDirectoryRepository,
    private readonly details: ClientDetailsRepository,
  ) {}
  async myNote(agencyId: string, viewer: DirectoryViewer, id: string) {
    const { note } = await this.noteSnapshot(agencyId, viewer, id);
    return { note: note?.body ?? null };
  }
  async noteSnapshot(agencyId: string, viewer: DirectoryViewer, id: string) {
    if (!viewer.holds.has("clients.edit")) throw new ForbiddenException();
    const company = await this.overview(agencyId, viewer, id);
    return { company, note: await this.details.noteSnapshot(agencyId, id, viewer.id) };
  }

  async page(agencyId: string, viewer: DirectoryViewer, query: PageRequest) {
    const { rows, total } = await this.companies.page(agencyId, scopeOf(viewer), query);
    return pageFrom(rows, total, query.page);
  }

  async team(agencyId: string, viewer: DirectoryViewer, id: string, page: number) {
    const scope = scopeOf(viewer);
    if (!isUuid(id)) throw notFound();
    const result = await this.companies.team(agencyId, scope, id, page);
    if (!result) throw notFound();
    return pageFrom(result.rows, result.total, page);
  }

  async overview(agencyId: string, viewer: DirectoryViewer, id: string) {
    const scope = scopeOf(viewer);
    if (!isUuid(id)) throw notFound();
    const company = await this.companies.find(agencyId, scope, id);
    if (!company) throw notFound();
    return { ...company, createdAt: company.createdAt.toISOString() };
  }
}
