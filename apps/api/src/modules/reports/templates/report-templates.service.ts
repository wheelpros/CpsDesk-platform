import { ConflictException, Injectable } from "@nestjs/common";
import type {
  CreatedReport,
  CreateReportTemplate,
  ReportTemplates,
  UpdateReportTemplate,
} from "@cpsdesk/contracts";
import type { Actor } from "@cpsdesk/db";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { isUuid, notFound } from "../../../core/http/not-found";
import { canRequest, canUseTemplates } from "../access/report-rules";
import { ReportViewerService } from "../access/report-viewer";
import { requireRight } from "../access/require-right";
import { ReportTemplatesRepository } from "./report-templates.repository";

/** Anyone who writes a plan loads templates; whoever requests reports keeps them. */
@Injectable()
export class ReportTemplatesService {
  constructor(
    private readonly viewers: ReportViewerService,
    private readonly templates: ReportTemplatesRepository,
  ) {}

  async list(agencyId: string, user: UserRow): Promise<ReportTemplates> {
    requireRight(canUseTemplates(await this.viewers.of(agencyId, user)));
    return { items: await this.templates.list(agencyId) };
  }

  async create(
    agencyId: string,
    user: UserRow,
    input: CreateReportTemplate,
    actor: Actor,
  ): Promise<CreatedReport> {
    await this.requireKeeper(agencyId, user);
    return { id: await this.templates.create(agencyId, user.id, input, actor) };
  }

  async update(
    agencyId: string,
    user: UserRow,
    id: string,
    input: UpdateReportTemplate,
    actor: Actor,
  ): Promise<void> {
    await this.requireKeeper(agencyId, user);
    const outcome = isUuid(id) ? await this.templates.update(agencyId, id, input, actor) : "gone";
    if (outcome === "gone") throw notFound();
    if (outcome === "stale") {
      throw new ConflictException("Someone else changed this template. Reload to see it.");
    }
  }

  async delete(agencyId: string, user: UserRow, id: string, actor: Actor): Promise<void> {
    await this.requireKeeper(agencyId, user);
    if (!isUuid(id) || !(await this.templates.delete(agencyId, id, actor))) throw notFound();
  }

  private async requireKeeper(agencyId: string, user: UserRow): Promise<void> {
    requireRight(canRequest(await this.viewers.of(agencyId, user)));
  }
}
