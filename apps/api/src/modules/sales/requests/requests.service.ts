import { Injectable } from "@nestjs/common";
import type {
  DemoRequest,
  DemoRequestPage,
  DemoRequestsQuery,
  DemoRequestStatus,
  NewDemoRequest,
} from "@cpsdesk/contracts";
import type { Actor } from "@cpsdesk/db";
import { isUuid, notFound } from "../../../core/http/not-found";
import { pageFrom } from "../../../core/http/paging";
import { DemoRequestsRepository, type DemoRequestRow } from "./requests.repository";

/** Who asked to see the demo, and how far the desk is with each of them. */
@Injectable()
export class DemoRequestsService {
  constructor(private readonly requests: DemoRequestsRepository) {}

  async receive(agencyId: string, request: NewDemoRequest): Promise<void> {
    await this.requests.add(agencyId, request);
  }

  async page(agencyId: string, query: DemoRequestsQuery): Promise<DemoRequestPage> {
    const { rows, total, counts } = await this.requests.page(agencyId, query);
    return { ...pageFrom(rows.map(toDemoRequest), total, query.page), counts };
  }

  async setStatus(
    agencyId: string,
    id: string,
    status: DemoRequestStatus,
    actor: Actor,
  ): Promise<DemoRequest> {
    requireId(id);
    return found(await this.requests.setStatus(agencyId, id, status, actor));
  }

  async saveNote(agencyId: string, id: string, note: string | null): Promise<DemoRequest> {
    requireId(id);
    return found(await this.requests.saveNote(agencyId, id, note));
  }

  async remove(agencyId: string, id: string, actor: Actor): Promise<void> {
    requireId(id);
    if (!(await this.requests.remove(agencyId, id, actor))) throw notFound();
  }
}

function requireId(id: string) {
  if (!isUuid(id)) throw notFound();
}

function found(row: DemoRequestRow | null): DemoRequest {
  if (!row) throw notFound();
  return toDemoRequest(row);
}

const toDemoRequest = ({ agencyId: _, receivedAt, ...row }: DemoRequestRow): DemoRequest => ({
  ...row,
  receivedAt: receivedAt.toISOString(),
});
