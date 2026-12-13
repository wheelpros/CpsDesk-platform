import { Injectable } from "@nestjs/common";
import { LINK_OPTIONS_PER_TYPE, type LinkOption, type MessageLinkCard } from "@cpsdesk/contracts";
import type { UserRow } from "../../../../core/auth/sessions/sessions.repository";
import { ProjectsService } from "../../../projects/projects.service";
import { unlessHidden, type LinkTarget } from "../link-target";

@Injectable()
export class ProjectLinkTarget implements LinkTarget {
  readonly type = "project";

  constructor(private readonly projects: ProjectsService) {}

  async card(agencyId: string, user: UserRow, id: string): Promise<MessageLinkCard | null> {
    const project = await unlessHidden(this.projects.get(agencyId, user, id));
    return project && { type: this.type, id, projectId: null, title: project.title };
  }

  async options(agencyId: string, user: UserRow, search: string): Promise<LinkOption[]> {
    const page = await this.projects.page(agencyId, user, { page: 1, q: search || undefined });
    return page.items
      .slice(0, LINK_OPTIONS_PER_TYPE)
      .map((item) => ({ type: this.type, id: item.id, projectId: null, title: item.title }));
  }
}
