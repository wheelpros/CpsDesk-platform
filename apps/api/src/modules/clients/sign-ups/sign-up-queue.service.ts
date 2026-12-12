import { ConflictException, ForbiddenException, Injectable } from "@nestjs/common";
import type {
  ApprovedSignUp,
  PageQuery,
  SignUpRequest,
  SignUpRequestDetail,
  SignUpRequestPage,
} from "@cpsdesk/contracts";
import type { Actor } from "@cpsdesk/db";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { isUuid, notFound } from "../../../core/http/not-found";
import { pageFrom } from "../../../core/http/paging";
import { PermissionService } from "../../../core/permissions/permission.service";
import { SignUpQueueRepository, type SignUpRequestRow } from "./sign-up-queue.repository";

/**
 * The queue of people asking to become clients. Those who decide
 * (clients.approve) see it, and so does anyone who sees every client
 * (clients.view_all), to know who is coming.
 */
@Injectable()
export class SignUpQueueService {
  constructor(
    private readonly requests: SignUpQueueRepository,
    private readonly permissions: PermissionService,
  ) {}

  async page(agencyId: string, viewer: UserRow, query: PageQuery): Promise<SignUpRequestPage> {
    await this.assertSeesQueue(agencyId, viewer);
    const { rows, total } = await this.requests.pendingPage(agencyId, query);
    return pageFrom(rows.map(toContract), total, query.page);
  }

  async detail(agencyId: string, viewer: UserRow, id: string): Promise<SignUpRequestDetail> {
    await this.assertSeesQueue(agencyId, viewer);
    const found = isUuid(id) ? await this.requests.findPending(agencyId, id) : null;
    if (!found) throw notFound();
    return { ...toContract(found.request), companyTaken: found.companyTaken };
  }

  async approve(agencyId: string, id: string, actor: Actor): Promise<ApprovedSignUp> {
    if (!isUuid(id)) throw notFound();
    const outcome = await this.requests.approve(agencyId, id, actor);
    if (outcome.kind === "gone") throw notFound();
    if (outcome.kind === "email_taken") {
      throw new ConflictException("This email already has an account here");
    }
    return { clientId: outcome.clientId };
  }

  async reject(agencyId: string, id: string, actor: Actor): Promise<void> {
    if (!isUuid(id) || !(await this.requests.reject(agencyId, id, actor))) throw notFound();
  }

  private async assertSeesQueue(agencyId: string, viewer: UserRow) {
    const [decides, seesAll] = await Promise.all([
      this.permissions.can(agencyId, viewer, "clients.approve"),
      this.permissions.can(agencyId, viewer, "clients.view_all"),
    ]);
    if (!decides && !seesAll) throw new ForbiddenException("You don't have permission to do that");
  }
}

function toContract(row: SignUpRequestRow): SignUpRequest {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    company: row.companyName,
    createdAt: row.createdAt.toISOString(),
  };
}
