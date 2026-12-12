import { Injectable } from "@nestjs/common";
import type { ClientContent } from "@cpsdesk/contracts";
import { and, sql } from "@cpsdesk/db";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { pageFrom } from "../../../core/http/paging";
import { ClientsService } from "../../clients/clients.service";
import { clientSees } from "../content-scope";
import { ContentViewerService } from "../content-viewer";
import { presentCard } from "../posts/post-view";
import { PostsRepository } from "../posts/posts.repository";

/**
 * The "Content visible" section of a client's profile: what this client
 * sees, from the same rule as their own Content page, so the two can't drift.
 */
@Injectable()
export class ClientContentService {
  constructor(
    private readonly clients: ClientsService,
    private readonly viewers: ContentViewerService,
    private readonly posts: PostsRepository,
  ) {}

  async page(
    agencyId: string,
    user: UserRow,
    clientId: string,
    page: number,
  ): Promise<ClientContent> {
    const { account } = await this.clients.visible(agencyId, user, clientId);
    const viewer = await this.viewers.staff(agencyId, user);
    const waiting = and(
      sql`"content_posts"."client_account_id" = ${account.id}`,
      sql`"content_posts"."approval" = 'pending'`,
    )!;
    const seen = and(
      clientSees(account.id),
      sql`"content_posts"."approval" is distinct from 'pending'`,
    )!;
    const [awaiting, visible] = await Promise.all([
      this.posts.cards(agencyId, viewer.id, waiting),
      this.posts.cards(agencyId, viewer.id, seen, page),
    ]);
    const items = visible.rows.map((row) => presentCard(viewer, row));
    return {
      ...pageFrom(items, visible.total, page),
      awaiting: awaiting.rows.map((row) => presentCard(viewer, row)),
    };
  }
}
