import { ConflictException, Inject, Injectable } from "@nestjs/common";
import {
  PAGE_SIZE,
  type CreateDemoLink,
  type DemoLink,
  type DemoLinkList,
  type MadeDemoLink,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { APP_CONFIG, webUrlOf, type AppConfig } from "../../../config";
import { hashToken } from "../../../core/auth/tokens";
import { isUuid, notFound } from "../../../core/http/not-found";
import { pageFrom } from "../../../core/http/paging";
import { DemoCopiesRepository } from "../copies/copies.repository";
import { isMainDemo } from "../demo-site";
import { newCopySubdomain, newLinkCode } from "./link-codes";
import { toDemoLink } from "./link-state";
import { DemoLinksRepository } from "./links.repository";

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * The main demo's Director gives visitors personal links, each to a copy of
 * the demo made for them. Everywhere else none of this exists.
 */
@Injectable()
export class DemoLinksService {
  constructor(
    private readonly links: DemoLinksRepository,
    private readonly copies: DemoCopiesRepository,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  async list(agency: AgencyRow, page: number): Promise<DemoLinkList> {
    this.requireMainDemo(agency);
    const { rows, total, active } = await this.links.page(agency.id, page, PAGE_SIZE);
    return {
      ...pageFrom(rows.map(toDemoLink), total, page),
      active,
      limit: this.config.DEMO_LINKS_LIMIT,
      usualDays: this.config.DEMO_LINK_DAYS,
    };
  }

  /** Answers with the address, which is known only now: the database keeps the code's hash. */
  async create(agency: AgencyRow, input: CreateDemoLink, actor: Actor): Promise<MadeDemoLink> {
    this.requireMainDemo(agency);
    const code = newLinkCode();
    const link = await this.links.create(
      agency.id,
      {
        ...input,
        codeHash: hashToken(code),
        copySubdomain: newCopySubdomain(),
        endsAt: new Date(Date.now() + this.config.DEMO_LINK_UNOPENED_DAYS * DAY_MS),
      },
      this.config.DEMO_LINKS_LIMIT,
      actor,
    );
    if (link === "full") throw tooMany();
    return { link: toDemoLink(link), url: webUrlOf(this.config, agency.subdomain, `/try/${code}`) };
  }

  async extend(agency: AgencyRow, id: string, days: number, actor: Actor): Promise<DemoLink> {
    this.requireMainDemo(agency, id);
    const limit = this.config.DEMO_LINKS_LIMIT;
    const link = await this.links.extend(agency.id, id, days, limit, actor);
    if (link === "full") throw tooMany();
    if (link === "gone") throw demoGone();
    if (!link) throw notFound();
    await this.copies.setEnd(link.copyAgencyId!, link.endsAt);
    return toDemoLink(link);
  }

  /** The copy first: if anything then fails, the visitor is out and the page still offers Stop. */
  async stop(agency: AgencyRow, id: string, actor: Actor): Promise<DemoLink> {
    await this.closeCopy(agency, id);
    const link = await this.links.markStopped(agency.id, id, actor);
    if (!link) throw notFound();
    return toDemoLink(link);
  }

  async remove(agency: AgencyRow, id: string, actor: Actor): Promise<void> {
    await this.closeCopy(agency, id);
    if (!(await this.links.markDeleted(agency.id, id, actor))) throw notFound();
  }

  private async closeCopy(agency: AgencyRow, id: string): Promise<void> {
    this.requireMainDemo(agency, id);
    const link = await this.links.find(agency.id, id);
    if (!link) throw notFound();
    if (link.copyAgencyId) await this.copies.endNow(link.copyAgencyId);
  }

  private requireMainDemo(agency: AgencyRow, id?: string) {
    if (!isMainDemo(this.config, agency)) throw notFound();
    if (id !== undefined && !isUuid(id)) throw notFound();
  }
}

const tooMany = () =>
  new ConflictException({
    code: "demo_links_full",
    message: "As many demos are open as can be at once. Stop one first.",
  });

const demoGone = () =>
  new ConflictException({
    code: "demo_gone",
    message: "This demo is no longer kept. Make a new link instead.",
  });
