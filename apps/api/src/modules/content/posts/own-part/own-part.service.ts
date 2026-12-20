import { ForbiddenException, Injectable } from "@nestjs/common";
import type { MyPostNote, MyPostStatus, Post } from "@cpsdesk/contracts";
import type { Actor } from "@cpsdesk/db";
import type { UserRow } from "../../../../core/auth/sessions/sessions.repository";
import { ContentViewerService } from "../../content-viewer";
import { PostsService } from "../posts.service";
import { OwnPartRepository } from "./own-part.repository";

/** A teammate's own part of a post: only they set it, nobody sets it for them. */
@Injectable()
export class OwnPartService {
  constructor(
    private readonly viewers: ContentViewerService,
    private readonly posts: PostsService,
    private readonly parts: OwnPartRepository,
  ) {}

  async set(
    agencyId: string,
    user: UserRow,
    postId: string,
    change: MyPostStatus | MyPostNote,
    actor: Actor,
  ): Promise<Post> {
    const viewer = await this.viewers.staff(agencyId, user);
    await this.posts.visible(agencyId, viewer, postId);
    const saved = await this.parts.set(agencyId, postId, viewer.id, change, actor);
    if (!saved) throw new ForbiddenException("You aren't on this post");
    return this.posts.get(agencyId, user, postId);
  }
}
