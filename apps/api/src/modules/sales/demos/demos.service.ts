import { ConflictException, Injectable } from "@nestjs/common";
import type {
  CreateDemo,
  DemoLink,
  DemoLinkList,
  DemoLinksQuery,
  SentDemo,
} from "@cpsdesk/contracts";
import type { Actor } from "@cpsdesk/db";
import { isUuid, notFound } from "../../../core/http/not-found";
import { toDemoRequest } from "../requests/request-row";
import { DemoSiteClient } from "./demo-site.client";
import { DemosRepository } from "./demos.repository";

/**
 * Private demos, made and run on the demo site. That site knows a visitor's
 * name and company; how to reach them, and who on the desk did what, stays here.
 */
@Injectable()
export class DemosService {
  constructor(
    private readonly site: DemoSiteClient,
    private readonly demos: DemosRepository,
  ) {}

  list(query: DemoLinksQuery): Promise<DemoLinkList> {
    return this.site.list(query);
  }

  /** For someone who didn't use the form. They join the requests, so their details have one home. */
  async create(agencyId: string, input: CreateDemo, actor: Actor): Promise<SentDemo> {
    const made = await this.makeDemo(input);
    const request = await this.demos.addRequest(agencyId, input, made.link, actor);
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
    const request = await this.demos.answerRequest(agencyId, requestId, input, made.link, actor);
    if (request) return { ...made, request: toDemoRequest(request) };
    // Answered or deleted from another window meanwhile. This demo is nobody's, so it goes.
    await this.site.remove(made.link.id);
    throw alreadySent();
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
    if (!removed && !(await this.demos.hasRequestFor(agencyId, id))) throw notFound();
    await this.demos.forget(agencyId, id, actor);
  }

  private makeDemo({ visitorName, company, businessType, days }: CreateDemo) {
    return this.site.create({ visitorName, company, businessType, days });
  }
}

/** Before it becomes part of an address on the demo site. */
function requireId(id: string) {
  if (!isUuid(id)) throw notFound();
}

const alreadySent = () =>
  new ConflictException({
    code: "demo_already_sent",
    message: "This request already has a demo",
  });
