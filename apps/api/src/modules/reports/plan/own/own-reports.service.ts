import { Injectable } from "@nestjs/common";
import type {
  ActivityReport,
  CreatedReport,
  CreateOwnReport,
  UnfinishedActivities,
  UpdateOwnReport,
} from "@cpsdesk/contracts";
import type { UserRow } from "../../../../core/auth/sessions/sessions.repository";
import { canCreateOwn, canEdit, isOwnReport, type ReportFacts } from "../../access/report-rules";
import { ReportViewerService, type ReportViewer } from "../../access/report-viewer";
import { ReportWritesRepository } from "../../access/report-writes.repository";
import { requireRight } from "../../access/require-right";
import { ReportReader } from "../../open/report-reader";
import { PeopleChecks } from "../../people/people-checks";
import { OwnReportsRepository } from "./own-reports.repository";
import { saveOwnDraft } from "./save-own-draft.repository";
import { UnfinishedRepository } from "./unfinished.repository";

const canEditOwn = (viewer: ReportViewer, report: ReportFacts) =>
  isOwnReport(report) && canEdit(viewer, report);

/** Someone's report on their own work, while it is a draft. */
@Injectable()
export class OwnReportsService {
  constructor(
    private readonly viewers: ReportViewerService,
    private readonly checks: PeopleChecks,
    private readonly ownReports: OwnReportsRepository,
    private readonly unfinishedWork: UnfinishedRepository,
    private readonly writes: ReportWritesRepository,
    private readonly reader: ReportReader,
  ) {}

  async create(agencyId: string, user: UserRow, input: CreateOwnReport): Promise<CreatedReport> {
    const viewer = await this.viewers.of(agencyId, user);
    requireRight(canCreateOwn(viewer));
    await this.checks.reviewers(agencyId, viewer.id, input.reviewerIds);
    return { id: await this.ownReports.create(agencyId, viewer.id, input) };
  }

  async unfinished(agencyId: string, user: UserRow): Promise<UnfinishedActivities> {
    const viewer = await this.viewers.of(agencyId, user);
    return { items: await this.unfinishedWork.of(agencyId, viewer.id) };
  }

  async update(
    agencyId: string,
    user: UserRow,
    reportId: string,
    input: UpdateOwnReport,
  ): Promise<ActivityReport> {
    const viewer = await this.viewers.of(agencyId, user);
    const current = await this.reader.open(agencyId, viewer, reportId);
    await this.checks.reviewersOn(agencyId, current, input.reviewerIds);
    const check = { allowed: canEditOwn, version: input.version };
    await this.writes.change(agencyId, viewer, reportId, check, (tx, report) =>
      saveOwnDraft(tx, report, input),
    );
    return this.reader.open(agencyId, viewer, reportId);
  }
}
