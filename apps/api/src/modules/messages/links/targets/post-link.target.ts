import { Injectable } from "@nestjs/common";
import { LINK_OPTIONS_PER_TYPE, type LinkOption, type MessageLinkCard } from "@cpsdesk/contracts";
import type { UserRow } from "../../../../core/auth/sessions/sessions.repository";
import { PostsService } from "../../../content/posts/posts.service";
import { unlessHidden, type LinkTarget } from "../link-target";

@Injectable()
export class PostLinkTarget implements LinkTarget {
  readonly type = "post";

  constructor(private readonly posts: PostsService) {}

  async card(agencyId: string, user: UserRow, id: string): Promise<MessageLinkCard | null> {
    const post = await unlessHidden(this.posts.get(agencyId, user, id));
    return post && { type: this.type, id, projectId: null, title: post.title };
  }

  async options(agencyId: string, user: UserRow, search: string): Promise<LinkOption[]> {
    const query = { page: 1, search: search || undefined, sort: "newest" } as const;
    const page = await this.posts.page(agencyId, user, query);
    return page.items
      .slice(0, LINK_OPTIONS_PER_TYPE)
      .map((item) => ({ type: this.type, id: item.id, projectId: null, title: item.title }));
  }
}
