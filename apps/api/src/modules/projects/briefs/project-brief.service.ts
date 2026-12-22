import { ForbiddenException, Injectable } from "@nestjs/common";
import type { ProjectBriefListQuery, ProjectBriefQuery } from "@cpsdesk/contracts";
import { isUuid, notFound } from "../../../core/http/not-found";
import { pageFrom } from "../../../core/http/paging";
import { staffReads } from "../../../core/permissions/staff-reads";
import type { StaffViewer } from "../project-viewer";
import { ProjectsRepository } from "../projects.repository";
import { ProjectBriefRepository } from "./project-brief.repository";

function requireProjects(viewer: StaffViewer) {
  if (!viewer.holds.has(staffReads.projects)) throw new ForbiddenException();
}

@Injectable()
export class ProjectBriefService {
  constructor(
    private readonly projects: ProjectsRepository,
    private readonly briefs: ProjectBriefRepository,
  ) {}

  async weekly(
    agencyId: string,
    viewer: StaffViewer,
    zone: string,
    from: string,
    clientId?: string,
  ) {
    requireProjects(viewer);
    const last = new Date(from);
    last.setUTCDate(last.getUTCDate() + 6);
    const to = last.toISOString().slice(0, 10);
    const completedPhases =
      clientId !== undefined && !isUuid(clientId)
        ? 0
        : await this.briefs.completed(agencyId, viewer, zone, from, clientId);
    return { from, to, completedPhases };
  }

  async list(agencyId: string, viewer: StaffViewer, query: ProjectBriefListQuery) {
    requireProjects(viewer);
    if (query.clientId !== undefined && !isUuid(query.clientId)) return pageFrom([], 0, query.page);
    const { rows, total } = await this.projects.page(agencyId, viewer, {
      client: query.clientId,
      page: query.page,
    });
    const items = rows.map(({ id, title, status }) => ({ id, title, status }));
    return pageFrom(items, total, query.page);
  }

  async team(agencyId: string, viewer: StaffViewer, id: string, page: number) {
    requireProjects(viewer);
    if (!isUuid(id)) throw notFound();
    const result = await this.briefs.team(agencyId, viewer, id, page);
    if (!result) throw notFound();
    return pageFrom(result.rows, result.total, page);
  }

  async get(agencyId: string, viewer: StaffViewer, query: ProjectBriefQuery) {
    requireProjects(viewer);
    if (!isUuid(query.id)) throw notFound();
    const brief = await this.briefs.find(agencyId, viewer, query);
    if (!brief) throw notFound();
    const { project, rows, total, estimate } = brief;
    return { ...project, estimate, milestones: pageFrom(rows, total, query.page) };
  }
}
