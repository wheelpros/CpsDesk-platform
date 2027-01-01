import { Injectable } from "@nestjs/common";
import {
  needsEstimate,
  type MyPostNote,
  type MyPostPart,
  type MyPostStatus,
  type Post,
} from "@cpsdesk/contracts";
import type { Actor } from "@cpsdesk/db";
import type { UserRow } from "../../../../core/auth/sessions/sessions.repository";
import { ownPartError } from "../../../assignments/own-part-refusal";
import { ContentViewerService } from "../../content-viewer";
import { cleanCaption } from "../clean-caption";
import { PostsService } from "../posts.service";
import { OwnPartRepository, type PostPartChange } from "./own-part.repository";

type PartTexts = Pick<MyPostPart, "caption" | "link">;

const cleanTexts = ({ caption, link }: PartTexts) => ({
  caption: caption && { from: caption.from, to: cleanCaption(caption.to) },
  link,
});

/** A teammate's own part of a post: the inputs they were given, their progress, estimate and note. */
@Injectable()
export class OwnPartService {
  constructor(
    private readonly viewers: ContentViewerService,
    private readonly posts: PostsService,
    private readonly parts: OwnPartRepository,
  ) {}

  /** The whole part at once, as the edit page sends it. */
  savePart(
    agencyId: string,
    user: UserRow,
    postId: string,
    { caption, link, ...work }: MyPostPart,
    actor: Actor,
  ): Promise<Post> {
    const texts = cleanTexts({ caption, link });
    return this.save(agencyId, user, postId, { ...work, texts }, actor);
  }

  /** Only the inputs they were given, leaving their progress and note as they are. */
  fill(
    agencyId: string,
    user: UserRow,
    postId: string,
    texts: PartTexts,
    actor: Actor,
  ): Promise<Post> {
    return this.save(agencyId, user, postId, { texts: cleanTexts(texts) }, actor);
  }

  /** An estimate sent with a status is kept only when the post asks for one and has none yet. */
  async set(
    agencyId: string,
    user: UserRow,
    postId: string,
    change: MyPostStatus | MyPostNote,
    actor: Actor,
  ): Promise<Post> {
    if (!("status" in change)) return this.save(agencyId, user, postId, change, actor);
    const post = await this.posts.get(agencyId, user, postId);
    const part = post.view === "staff" && post.teammates.find((mate) => mate.id === user.id);
    const { status, estimateMinutes } = change;
    const isAsked = part && needsEstimate(part, status);
    return this.save(
      agencyId,
      user,
      postId,
      isAsked ? { status, estimateMinutes } : { status },
      actor,
    );
  }

  setEstimate(
    agencyId: string,
    user: UserRow,
    postId: string,
    estimateMinutes: number,
    actor: Actor,
  ): Promise<Post> {
    return this.save(agencyId, user, postId, { estimateMinutes }, actor);
  }

  private async save(
    agencyId: string,
    user: UserRow,
    postId: string,
    change: PostPartChange,
    actor: Actor,
  ): Promise<Post> {
    const viewer = await this.viewers.staff(agencyId, user);
    await this.posts.visible(agencyId, viewer, postId);
    const refused = await this.parts.save(agencyId, postId, viewer.id, change, actor);
    if (refused) throw ownPartError(refused, "post");
    return this.posts.get(agencyId, user, postId);
  }
}
