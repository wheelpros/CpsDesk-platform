import { Injectable } from "@nestjs/common";
import type {
  CreateDemo,
  DemoLink,
  DemoLinkList,
  DemoLinksQuery,
  MadeDemoLink,
} from "@cpsdesk/contracts";
import type { Actor } from "@cpsdesk/db";
import { isUuid, notFound } from "../../../core/http/not-found";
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

  async create(agencyId: string, input: CreateDemo, actor: Actor): Promise<MadeDemoLink> {
    const { visitorName, company, businessType, days } = input;
    const made = await this.site.create({ visitorName, company, businessType, days });
    await this.demos.addWithRequest(agencyId, input, made.link, actor);
    return made;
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

  async remove(agencyId: string, id: string, actor: Actor): Promise<void> {
    requireId(id);
    await this.site.remove(id);
    await this.demos.forget(agencyId, id, actor);
  }
}

/** Before it becomes part of an address on the demo site. */
function requireId(id: string) {
  if (!isUuid(id)) throw notFound();
}
