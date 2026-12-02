import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
} from "@nestjs/common";
import {
  CONTENT_CAPTION_TEXT_MAX_LENGTH,
  type ContentListQuery,
  type ContentOptions,
  type ContentPage,
  type ContentTeamOptions,
  type CreatePost,
  type CreatedPost,
  type MyPostNote,
  type MyPostStatus,
  type Post,
  type UpdatePost,
} from "@cpsdesk/contracts";
import type { Actor } from "@cpsdesk/db";
import type { UserRow } from "../../../core/auth/sessions.repository";
import { sanitizeRichText } from "../../../core/html/rich-text";
import { isUuid, notFound } from "../../../core/http/not-found";
import { pageFrom } from "../../../core/http/paging";
import { StorageService } from "../../../core/storage/storage.service";
import { ContentPeopleRepository } from "../content-people.repository";
import { canCreate, canEditPost, canManagePost, canPublish } from "../content-rules";
import { ContentViewerService, type ContentViewer, type StaffViewer } from "../content-viewer";
import { OwnPartRepository } from "./own-part.repository";
import { presentCard, presentPost } from "./post-view";
import { PostWritesRepository, type PostValues } from "./post-writes.repository";
import { PostsRepository, type PostRecord } from "./posts.repository";

export const STALE_POST = "Someone else changed this post. Reload to see their changes.";

/** Content posts: the page, one post, and staff's changes to them. */
@Injectable()
export class PostsService {
  constructor(
    private readonly viewers: ContentViewerService,
    private readonly posts: PostsRepository,
    private readonly writes: PostWritesRepository,
    private readonly ownParts: OwnPartRepository,
    private readonly people: ContentPeopleRepository,
    private readonly storage: StorageService,
  ) {}

  async page(agencyId: string, user: UserRow, query: ContentListQuery): Promise<ContentPage> {
    const viewer = await this.viewers.of(agencyId, user);
    const { rows, total, awaiting } = await this.posts.page(agencyId, viewer, query);
    const items = rows.map((row) => presentCard(viewer, row));
    return { ...pageFrom(items, total, query.page), awaiting };
  }

  async options(agencyId: string, user: UserRow): Promise<ContentOptions> {
    const viewer = await this.viewers.staff(agencyId, user);
    const clients = await this.people.clientsFor(agencyId, viewer);
    return { clients, can: { create: canCreate(viewer), publish: canPublish(viewer) } };
  }

  async teamOptions(
    agencyId: string,
    user: UserRow,
    clientId: string | undefined,
  ): Promise<ContentTeamOptions> {
    const viewer = await this.viewers.staff(agencyId, user);
    if (clientId) await this.checkClient(agencyId, viewer, clientId);
    const pool = await this.people.pool(agencyId, clientId ?? null);
    return {
      people: pool.map((person) => ({
        id: person.id,
        name: person.name,
        role: (person.role ?? "admin") as ContentTeamOptions["people"][number]["role"],
      })),
    };
  }

  async get(agencyId: string, user: UserRow, postId: string): Promise<Post> {
    const viewer = await this.viewers.of(agencyId, user);
    return presentPost(viewer, await this.visible(agencyId, viewer, postId));
  }

  async create(
    agencyId: string,
    user: UserRow,
    input: CreatePost,
    actor: Actor,
  ): Promise<CreatedPost> {
    const viewer = await this.viewers.staff(agencyId, user);
    if (!canCreate(viewer)) throw new ForbiddenException("You can't create posts");
    const values = await this.valuesFor(agencyId, viewer, input);
    const teammates = await this.checkTeam(agencyId, input.clientId, input.teammates, []);
    const id = await this.writes.create(agencyId, values, teammates, input.idempotencyKey, actor);
    return { id };
  }

  async update(
    agencyId: string,
    user: UserRow,
    postId: string,
    input: UpdatePost,
    actor: Actor,
  ): Promise<Post> {
    const viewer = await this.viewers.staff(agencyId, user);
    const record = await this.visible(agencyId, viewer, postId);
    const facts = factsOf(record);
    if (!canEditPost(viewer, facts)) throw new ForbiddenException("You can't edit this post");
    const values = await this.valuesFor(agencyId, viewer, input);
    const already = record.teammates.map((mate) => mate.id);
    const teammates = canManagePost(viewer, facts)
      ? await this.checkTeam(agencyId, input.clientId, input.teammates, already)
      : null;
    const outcome = await this.writes.update(
      agencyId,
      postId,
      input.version,
      values,
      teammates,
      actor,
    );
    if (outcome === "gone") throw notFound();
    if (outcome === "stale") throw new ConflictException(STALE_POST);
    return this.get(agencyId, user, postId);
  }

  async delete(agencyId: string, user: UserRow, postId: string, actor: Actor): Promise<void> {
    const viewer = await this.viewers.staff(agencyId, user);
    const record = await this.visible(agencyId, viewer, postId);
    if (!canManagePost(viewer, factsOf(record))) {
      throw new ForbiddenException("You can't delete this post");
    }
    const keys = await this.writes.delete(agencyId, postId, actor);
    if (!keys) throw notFound();
    await this.storage.removeQuietly(keys);
  }

  async setOwn(
    agencyId: string,
    user: UserRow,
    postId: string,
    change: MyPostStatus | MyPostNote,
    actor: Actor,
  ): Promise<Post> {
    const viewer = await this.viewers.staff(agencyId, user);
    await this.visible(agencyId, viewer, postId);
    const saved = await this.ownParts.set(agencyId, postId, viewer.id, change, actor);
    if (!saved) throw new ForbiddenException("You aren't on this post");
    return this.get(agencyId, user, postId);
  }

  /** The post, if the viewer may see it. Otherwise the same 404 as for one that isn't there. */
  async visible(agencyId: string, viewer: ContentViewer, postId: string): Promise<PostRecord> {
    if (!isUuid(postId)) throw notFound();
    const record = await this.posts.find(agencyId, viewer, postId);
    if (!record) throw notFound();
    return record;
  }

  private async valuesFor(
    agencyId: string,
    viewer: StaffViewer,
    input: CreatePost | UpdatePost,
  ): Promise<PostValues> {
    const publishes = input.publishNow || input.date !== null;
    if (publishes && !canPublish(viewer)) {
      throw new ForbiddenException("Only someone who can publish schedules or publishes posts");
    }
    if (input.clientId === null && !canPublish(viewer)) {
      throw new ForbiddenException("Only someone who can publish makes a public post");
    }
    if (input.clientId) await this.checkClient(agencyId, viewer, input.clientId);
    const caption = sanitizeRichText(input.caption);
    if (caption.textLength > CONTENT_CAPTION_TEXT_MAX_LENGTH) {
      throw new BadRequestException(
        `caption: keep it to ${CONTENT_CAPTION_TEXT_MAX_LENGTH} characters`,
      );
    }
    return {
      title: input.title,
      clientAccountId: input.clientId,
      platform: input.platform,
      type: input.type,
      shape: input.shape,
      caption: caption.html,
      link: input.link,
      priority: input.priority,
      dueDate: input.dueDate,
      notes: input.notes,
      date: input.publishNow ? null : input.date,
      time: input.publishNow || !input.date ? null : input.time,
      status: publishes ? "published" : "draft",
    };
  }

  private async checkClient(agencyId: string, viewer: StaffViewer, clientId: string) {
    const [client] = await this.people.clientsFor(agencyId, viewer, clientId);
    if (!client) throw notFound();
  }

  /**
   * Newcomers come from the client's team (any staff for a public post):
   * anyone else would be told about a post they can't open. Who is already
   * on the post may stay when the client changes; the form flags them.
   */
  private async checkTeam(
    agencyId: string,
    clientId: string | null,
    wanted: readonly { userId: string }[],
    already: readonly string[],
  ): Promise<string[]> {
    const ids = [...new Set(wanted.map((mate) => mate.userId))];
    const newcomers = ids.filter((id) => !already.includes(id));
    if (!newcomers.length) return ids;
    const pool = new Set((await this.people.pool(agencyId, clientId)).map((person) => person.id));
    if (newcomers.some((id) => !pool.has(id))) {
      throw new BadRequestException("teammates: only the client's team can work on its posts");
    }
    return ids;
  }
}

export const factsOf = (record: PostRecord) => ({
  ...record.post,
  isOnPost: record.isOnPost,
  isOnClientTeam: record.isOnClientTeam,
});
