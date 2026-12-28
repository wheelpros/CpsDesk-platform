import { ConflictException, Inject, Injectable } from "@nestjs/common";
import type {
  CreateDemoLink,
  DemoLink,
  DemoLinkList,
  DemoLinksQuery,
  MadeDemoLink,
} from "@cpsdesk/contracts";
import type { AgencyRow } from "@cpsdesk/db";
import { APP_CONFIG, webUrlOf, type AppConfig } from "../../../config";
import { hashToken } from "../../../core/auth/tokens";
import { isUuid, notFound } from "../../../core/http/not-found";
import { pageFrom } from "../../../core/http/paging";
import { DemoCopiesRepository } from "../copies/copies.repository";
import { newCopySubdomain, newLinkCode } from "./link-codes";
import { toDemoLink } from "./link-state";
import { DemoLinksRepository } from "./links.repository";

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Personal links for visitors, each to a copy of the demo made for them. The
 * sales desk asks for them and keeps its own record of who did what.
 */
@Injectable()
export class DemoLinksService {
  constructor(
    private readonly links: DemoLinksRepository,
    private readonly copies: DemoCopiesRepository,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  async list(agencyId: string, query: DemoLinksQuery): Promise<DemoLinkList> {
    const { rows, total, active } = await this.links.page(agencyId, query);
    return {
      ...pageFrom(rows.map(toDemoLink), total, query.page),
      active,
      limit: this.config.DEMO_LINKS_LIMIT,
    };
  }

  /** Answers with the address, which is known only now: the database keeps the code's hash. */
  async create(agency: AgencyRow, input: CreateDemoLink): Promise<MadeDemoLink> {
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
    );
    if (link === "full") throw tooMany();
    return { link: toDemoLink(link), url: webUrlOf(this.config, agency.subdomain, `/try/${code}`) };
  }

  async extend(agencyId: string, id: string, days: number): Promise<DemoLink> {
    requireId(id);
    const link = await this.links.extend(agencyId, id, days, this.config.DEMO_LINKS_LIMIT);
    if (link === "full") throw tooMany();
    if (link === "gone") throw demoGone();
    if (!link) throw notFound();
    await this.copies.setEnd(link.copyAgencyId!, link.endsAt);
    return toDemoLink(link);
  }

  /** The copy first: if anything then fails, the visitor is out and the desk still offers Stop. */
  async stop(agencyId: string, id: string): Promise<DemoLink> {
    await this.closeCopy(agencyId, id);
    const link = await this.links.markStopped(agencyId, id);
    if (!link) throw notFound();
    return toDemoLink(link);
  }

  async remove(agencyId: string, id: string): Promise<void> {
    await this.closeCopy(agencyId, id);
    if (!(await this.links.markDeleted(agencyId, id))) throw notFound();
  }

  private async closeCopy(agencyId: string, id: string): Promise<void> {
    requireId(id);
    const link = await this.links.find(agencyId, id);
    if (!link) throw notFound();
    if (link.copyAgencyId) await this.copies.endNow(link.copyAgencyId);
  }
}

function requireId(id: string) {
  if (!isUuid(id)) throw notFound();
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
