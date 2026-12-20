import { ConflictException, ForbiddenException, Injectable } from "@nestjs/common";
import type { MyPostNote, MyPostStatus, Post } from "@cpsdesk/contracts";
import type { Actor } from "@cpsdesk/db";
import type { UserRow } from "../../../../core/auth/sessions/sessions.repository";
import { ContentViewerService } from "../../content-viewer";
import { PostsService } from "../posts.service";
import { OwnEstimateRepository } from "./own-estimate.repository";
import { OwnPartRepository } from "./own-part.repository";

const NOT_ON_POST = "You aren't on this post";

/** A teammate's own part of a post: only they set it, nobody sets it for them. */
@Injectable()
export class OwnPartService {
  constructor(
    private readonly viewers: ContentViewerService,
    private readonly posts: PostsService,
    private readonly parts: OwnPartRepository,
    private readonly estimates: OwnEstimateRepository,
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
    if (!saved) throw new ForbiddenException(NOT_ON_POST);
    return this.posts.get(agencyId, user, postId);
  }

  async setEstimate(
    agencyId: string,
    user: UserRow,
    postId: string,
    estimateMinutes: number,
    actor: Actor,
  ): Promise<Post> {
    const viewer = await this.viewers.staff(agencyId, user);
    await this.posts.visible(agencyId, viewer, postId);
    const outcome = await this.estimates.set(agencyId, postId, viewer.id, estimateMinutes, actor);
    if (outcome === "not_on_post") throw new ForbiddenException(NOT_ON_POST);
    if (outcome === "not_in_progress") {
      throw new ConflictException("Your part must be in progress to change its estimate.");
    }
    return this.posts.get(agencyId, user, postId);
  }
}
