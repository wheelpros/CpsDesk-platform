import { ConflictException, Injectable } from "@nestjs/common";
import {
  SAMPLE_BY_INDUSTRY,
  type CreateDemo,
  type DemoLink,
  type DemoLinkList,
  type DemoLinkState,
  type DemoLinksQuery,
  type SavedDemoLink,
  type SentDemo,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { isUuid, notFound } from "../../../core/http/not-found";
import { toDemoRequest } from "../requests/request-row";
import { DemoSiteClient } from "./demo-site.client";
import { DemosRepository } from "./demos.repository";
import { DemoLinkMailer } from "./email/demo-link.mailer";

/** Where a demo stands while its link leads somewhere, or soon will. */
const OPENABLE = new Set<DemoLinkState>(["preparing", "not_opened", "active"]);

/**
 * Private demos, made and run on the demo site. That site knows a visitor's
 * name and company; how to reach them, and who on the desk did what, stays here.
 */
@Injectable()
export class DemosService {
  constructor(
    private readonly site: DemoSiteClient,
    private readonly demos: DemosRepository,
    private readonly mailer: DemoLinkMailer,
  ) {}

  list(query: DemoLinksQuery): Promise<DemoLinkList> {
    return this.site.list(query);
  }

  /** For someone who didn't use the form. They join the requests, so their details have one home. */
  async create(agencyId: string, input: CreateDemo, actor: Actor): Promise<SentDemo> {
    const made = await this.makeDemo(input);
    const request = await this.demos.addRequest(agencyId, input, made, actor);
    return { ...made, request: toDemoRequest(request) };
  }

  /** For someone who asked, with their details as they were checked before sending. */
  async createFor(
    agencyId: string,
    requestId: string,
    input: CreateDemo,
    actor: Actor,
  ): Promise<SentDemo> {
    requireId(requestId);
    const waiting = await this.demos.findRequest(agencyId, requestId);
    if (!waiting) throw notFound();
    if (waiting.demoLinkId) throw alreadySent();

    const made = await this.makeDemo(input);
    const request = await this.demos.answerRequest(agencyId, requestId, input, made, actor);
    if (request) return { ...made, request: toDemoRequest(request) };
    // Answered or deleted from another window meanwhile. This demo is nobody's, so it goes.
    await this.site.remove(made.link.id);
    throw alreadySent();
  }

  /** Not found once its request is deleted, which held the link. */
  async savedLink(agencyId: string, id: string): Promise<SavedDemoLink> {
    requireId(id);
    const request = await this.demos.findRequestOf(agencyId, id);
    if (!request?.demoLinkUrl) throw notFound();
    return { url: request.demoLinkUrl, visitorName: request.name, email: request.email };
  }

  async email(agency: AgencyRow, id: string, actor: Actor): Promise<void> {
    const { url, email } = await this.savedLink(agency.id, id);
    const link = await this.site.find(id);
    if (!link) throw notFound();
    if (!OPENABLE.has(link.state)) throw notOpen();
    await this.mailer.send(agency, email, link, url);
    await this.demos.record(agency.id, actor, "demo_link.emailed", link);
  }

  async extend(agencyId: string, id: string, days: number, actor: Actor): Promise<DemoLink> {
    requireId(id);
    const link = await this.site.extend(id, { days });
    await this.demos.record(agencyId, actor, "demo_link.extended", link, { days });
    return link;
  }

  async stop(agencyId: string, id: string, actor: Actor): Promise<DemoLink> {
    requireId(id);
    const link = await this.site.stop(id);
    await this.demos.record(agencyId, actor, "demo_link.stopped", link);
    return link;
  }

  /** A demo the site already deleted still counts while a request points at it: its answer got lost last time. */
  async remove(agencyId: string, id: string, actor: Actor): Promise<void> {
    requireId(id);
    const removed = await this.site.remove(id);
    if (!removed && !(await this.demos.findRequestOf(agencyId, id))) throw notFound();
    await this.demos.forget(agencyId, id, actor);
  }

  private makeDemo({ visitorName, company, industry, days }: CreateDemo) {
    const businessType = SAMPLE_BY_INDUSTRY[industry];
    return this.site.create({ visitorName, company, businessType, days });
  }
}

/** Before it becomes part of an address on the demo site. */
function requireId(id: string) {
  if (!isUuid(id)) throw notFound();
}

const notOpen = () =>
  new ConflictException({ code: "demo_not_open", message: "This demo isn't open now" });

const alreadySent = () =>
  new ConflictException({
    code: "demo_already_sent",
    message: "This request already has a demo",
  });
