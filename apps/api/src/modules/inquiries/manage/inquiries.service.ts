import { Injectable } from "@nestjs/common";
import type {
  CreateInquiry,
  InquiriesQuery,
  InquiryDetail,
  InquiryOwners,
  InquiryPage,
  InquiryStatus,
  UpdateInquiry,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { isUuid, notFound } from "../../../core/http/not-found";
import { pageFrom } from "../../../core/http/paging";
import { todayIn } from "../../../core/time/today-in";
import { closesInThePast, unknownOwner } from "../inquiry-errors";
import { InquiryViewerService, requireManager, type InquiryViewer } from "../inquiry-viewer";
import { InquiriesRepository } from "./inquiries.repository";
import { InquiryLifecycleRepository } from "./inquiry-lifecycle.repository";
import { InquiryWritesRepository } from "./inquiry-writes.repository";

/** The Inquiries page: finding inquiries, building them, closing and removing them. */
@Injectable()
export class InquiriesService {
  constructor(
    private readonly viewers: InquiryViewerService,
    private readonly inquiries: InquiriesRepository,
    private readonly writes: InquiryWritesRepository,
    private readonly lifecycle: InquiryLifecycleRepository,
  ) {}

  async page(agencyId: string, user: UserRow, query: InquiriesQuery): Promise<InquiryPage> {
    const viewer = await this.viewers.of(agencyId, user);
    return this.listFor(agencyId, viewer, query);
  }
  async listFor(
    agencyId: string,
    viewer: InquiryViewer,
    query: InquiriesQuery,
  ): Promise<InquiryPage> {
    const { items, total, ...summary } = await this.inquiries.page(agencyId, query, viewer.id);
    return { ...pageFrom(items, total, query.page), ...summary, canManage: viewer.manages };
  }

  async owners(agencyId: string, user: UserRow): Promise<InquiryOwners> {
    requireManager(await this.viewers.of(agencyId, user));
    return { items: await this.inquiries.possibleOwners(agencyId) };
  }

  async markRead(agencyId: string, user: UserRow, id: string) {
    await this.open(agencyId, user, id);
    await this.inquiries.markRead(agencyId, id, user.id);
  }

  async open(agencyId: string, user: UserRow, id: string): Promise<InquiryDetail> {
    return this.visible(agencyId, await this.viewers.of(agencyId, user), id);
  }

  async create(
    agency: AgencyRow,
    user: UserRow,
    input: CreateInquiry,
    actor: Actor,
  ): Promise<InquiryDetail> {
    const viewer = await this.viewers.of(agency.id, user);
    requireManager(viewer);
    await this.checkInput(agency, input, null);
    const id = await this.writes.create(agency.id, input, actor);
    return this.visible(agency.id, viewer, id);
  }

  async update(
    agency: AgencyRow,
    user: UserRow,
    id: string,
    input: UpdateInquiry,
    actor: Actor,
  ): Promise<InquiryDetail> {
    const viewer = await this.viewers.of(agency.id, user);
    requireManager(viewer);
    const before = await this.visible(agency.id, viewer, id);
    await this.checkInput(agency, input, before.closesOn);
    await this.writes.update(agency.id, id, input, actor);
    return this.visible(agency.id, viewer, id);
  }

  async setStatus(
    agencyId: string,
    user: UserRow,
    id: string,
    status: InquiryStatus,
    actor: Actor,
  ): Promise<InquiryDetail> {
    const viewer = await this.viewers.of(agencyId, user);
    requireManager(viewer);
    if (!isUuid(id) || !(await this.lifecycle.setStatus(agencyId, id, status, actor)))
      throw notFound();
    return this.visible(agencyId, viewer, id);
  }

  async duplicate(
    agencyId: string,
    user: UserRow,
    id: string,
    actor: Actor,
  ): Promise<InquiryDetail> {
    const viewer = await this.viewers.of(agencyId, user);
    requireManager(viewer);
    const copyId = isUuid(id) ? await this.lifecycle.duplicate(agencyId, id, actor) : null;
    if (!copyId) throw notFound();
    return this.visible(agencyId, viewer, copyId);
  }

  async delete(agencyId: string, user: UserRow, id: string, actor: Actor): Promise<void> {
    requireManager(await this.viewers.of(agencyId, user));
    if (!isUuid(id) || !(await this.lifecycle.delete(agencyId, id, actor))) throw notFound();
  }

  /**
   * The owner must be someone who can follow leads up, and a new closing day
   * can't already be over. An unchanged one may be: the inquiry has simply ended.
   */
  private async checkInput(
    agency: AgencyRow,
    input: CreateInquiry,
    storedClosesOn: string | null,
  ): Promise<void> {
    const owners = await this.inquiries.possibleOwners(agency.id);
    if (!owners.some((owner) => owner.id === input.ownerUserId)) throw unknownOwner();
    const changed = input.closesOn !== storedClosesOn;
    if (input.closesOn && changed && input.closesOn < todayIn(agency.timeZone, new Date())) {
      throw closesInThePast();
    }
  }

  async visible(agencyId: string, viewer: InquiryViewer, id: string): Promise<InquiryDetail> {
    const inquiry = isUuid(id) ? await this.inquiries.find(agencyId, id, viewer.id) : null;
    if (!inquiry) throw notFound();
    return { ...inquiry, canManage: viewer.manages };
  }
}
