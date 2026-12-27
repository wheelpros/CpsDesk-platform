import { ForbiddenException, Injectable } from "@nestjs/common";
import type {
  InviteClient,
  LeadDetail,
  LeadPage,
  LeadsQuery,
  LeadStatus,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { isUuid, notFound } from "../../../core/http/not-found";
import { pageFrom } from "../../../core/http/paging";
import { ClientInvitesService } from "../../clients/invitations/client-invites.service";
import { NotificationRecorder } from "../../notifications/record/notification-recorder";
import { alreadyClient } from "../inquiry-errors";
import { InquiryViewerService, requireManager, type InquiryViewer } from "../inquiry-viewer";
import { LeadDetailRepository, type StoredLead } from "./lead-detail.repository";
import { LeadExportRepository } from "./lead-export.repository";
import { leadSheet } from "./lead-sheet";
import { LeadWritesRepository } from "./lead-writes.repository";
import { LeadsRepository, type LeadDates } from "./leads.repository";

export interface ExportedLeads {
  fileName: string;
  body: Buffer;
}

const cannot = () => new ForbiddenException("You don't have permission to do that");

/**
 * Everyone with the Inquiries page reads every lead. The inquiry's owner and
 * the managers work them; only managers delete them.
 */
const canWork = (viewer: InquiryViewer, lead: StoredLead) =>
  viewer.manages || lead.owner.id === viewer.id;

@Injectable()
export class LeadsService {
  constructor(
    private readonly viewers: InquiryViewerService,
    private readonly leads: LeadsRepository,
    private readonly details: LeadDetailRepository,
    private readonly writes: LeadWritesRepository,
    private readonly exports: LeadExportRepository,
    private readonly clients: ClientInvitesService,
    private readonly notifications: NotificationRecorder,
  ) {}

  async page(agencyId: string, user: UserRow, query: LeadsQuery): Promise<LeadPage> {
    const viewer = await this.viewers.of(agencyId, user);
    return this.listFor(agencyId, viewer, query);
  }
  async listFor(agencyId: string, viewer: InquiryViewer, query: LeadsQuery, dates?: LeadDates) {
    const ownedBy = query.workable && !viewer.manages ? viewer.id : null;
    const { items, total, counts } = await this.leads.page(agencyId, query, ownedBy, dates);
    return { ...pageFrom(items, total, query.page), counts };
  }

  async open(agencyId: string, user: UserRow, id: string): Promise<LeadDetail> {
    const viewer = await this.viewers.of(agencyId, user);
    return this.readFor(agencyId, viewer, id);
  }
  async readFor(agencyId: string, viewer: InquiryViewer, id: string) {
    return this.detailFor(viewer, await this.find(agencyId, id));
  }

  /** "client" is never set by hand, and a lead stays a client while its client exists. */
  async setStatus(
    agencyId: string,
    user: UserRow,
    id: string,
    status: LeadStatus,
    actor: Actor,
  ): Promise<LeadDetail> {
    const { viewer } = await this.workable(agencyId, user, id, { notClient: true });
    await this.writes.setStatus(agencyId, id, status, actor);
    return this.detailFor(viewer, await this.find(agencyId, id));
  }

  async addNote(agencyId: string, user: UserRow, id: string, body: string): Promise<LeadDetail> {
    const { viewer } = await this.workable(agencyId, user, id);
    await this.writes.addNote(agencyId, id, viewer, body);
    return this.detailFor(viewer, await this.find(agencyId, id));
  }

  async prepareClient(agencyId: string, user: UserRow, id: string, input: InviteClient) {
    const target = await this.workable(agencyId, user, id, { notClient: true });
    if (!target.viewer.makesClients) throw cannot();
    await this.clients.assertFree(agencyId, input.ownerEmail);
    return target;
  }

  /** Invites the client the way the Clients page does, then ties the lead to it. */
  async makeClient(
    agency: AgencyRow,
    user: UserRow,
    id: string,
    input: InviteClient,
    actor: Actor,
  ): Promise<LeadDetail> {
    const { viewer } = await this.prepareClient(agency.id, user, id, input);
    const client = await this.clients.invite(agency, user, input, actor);
    await this.writes.linkClient(agency.id, id, client.id, actor);
    return this.detailFor(viewer, await this.find(agency.id, id));
  }

  async delete(agencyId: string, user: UserRow, id: string, actor: Actor): Promise<void> {
    requireManager(await this.viewers.of(agencyId, user));
    if (!isUuid(id) || !(await this.writes.delete(agencyId, id, actor))) throw notFound();
    await this.notifications.targetGone(agencyId, "leads.new", id);
  }

  async export(agency: AgencyRow, user: UserRow, inquiryId: string, actor: Actor) {
    await this.viewers.of(agency.id, user);
    const data = isUuid(inquiryId) ? await this.exports.read(agency.id, inquiryId, actor) : null;
    if (!data) throw notFound();
    const body = await leadSheet(data, user.locale ?? agency.defaultLocale, agency.timeZone);
    return { fileName: `${data.title}.xlsx`, body } satisfies ExportedLeads;
  }

  /** The lead, if the viewer may follow it up. */
  async workable(
    agencyId: string,
    user: UserRow,
    id: string,
    { notClient = false } = {},
  ): Promise<{ viewer: InquiryViewer; lead: StoredLead }> {
    const viewer = await this.viewers.of(agencyId, user);
    const lead = await this.find(agencyId, id);
    if (!canWork(viewer, lead)) throw cannot();
    if (notClient && lead.client) throw alreadyClient();
    return { viewer, lead };
  }

  private async find(agencyId: string, id: string): Promise<StoredLead> {
    const lead = isUuid(id) ? await this.details.find(agencyId, id) : null;
    if (!lead) throw notFound();
    return lead;
  }

  private detailFor(viewer: InquiryViewer, lead: StoredLead): LeadDetail {
    return { ...lead, can: { work: canWork(viewer, lead), delete: viewer.manages } };
  }
}
