import { ConflictException, ForbiddenException, Injectable } from "@nestjs/common";
import {
  type ContentListQuery,
  type ContentOptions,
  type ContentPage,
  type ContentTeamOptions,
  type CreatePost,
  type CreatedPost,
  type Post,
  type UpdatePost,
} from "@cpsdesk/contracts";
import type { Actor } from "@cpsdesk/db";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { isUuid, notFound } from "../../../core/http/not-found";
import { pageFrom } from "../../../core/http/paging";
import { StorageService } from "../../../core/storage/storage.service";
import { teamAccess } from "../../notifications/record/newcomers";
import { ContentPeopleRepository } from "../content-people.repository";
import {
  canAskApproval,
  canCreate,
  canEditPost,
  canManagePost,
  canPublish,
} from "../content-rules";
import { PostGoingLiveService } from "../going-live/post-going-live.service";
import { AssignmentNotifier } from "../notify/assignment-notifier";
import { ContentViewerService, type ContentViewer } from "../content-viewer";
import { PostChecks } from "./post-checks";
import { presentCard, presentPost } from "./post-view";
import type { WantedTeammate } from "./post-teammates.repository";
import { PostWritesRepository } from "./post-writes.repository";
import { PostsRepository, type PostRecord } from "./posts.repository";

export const STALE_POST = "Someone else changed this post. Reload to see their changes.";

const clientLocked = () =>
  new ConflictException({
    code: "client_locked",
    message: "The client can't change: a client was asked to approve this post or can see it now.",
  });

/** Content posts: the page, one post, and staff's changes to them. */
@Injectable()
export class PostsService {
  constructor(
    private readonly viewers: ContentViewerService,
    private readonly posts: PostsRepository,
    private readonly writes: PostWritesRepository,
    private readonly people: ContentPeopleRepository,
    private readonly storage: StorageService,
    private readonly checks: PostChecks,
    private readonly assignments: AssignmentNotifier,
    private readonly goingLive: PostGoingLiveService,
  ) {}

  async page(agencyId: string, user: UserRow, query: ContentListQuery): Promise<ContentPage> {
    const viewer = await this.viewers.of(agencyId, user);
    return this.listFor(agencyId, viewer, query);
  }
  async listFor(
    agencyId: string,
    viewer: ContentViewer,
    query: ContentListQuery,
  ): Promise<ContentPage> {
    const { rows, total, awaiting } = await this.posts.page(agencyId, viewer, query);
    const items = rows.map((row) => presentCard(viewer, row));
    return { ...pageFrom(items, total, query.page), awaiting };
  }

  async options(agencyId: string, user: UserRow): Promise<ContentOptions> {
    const viewer = await this.viewers.staff(agencyId, user);
    const clients = await this.people.clientsFor(agencyId, viewer);
    return {
      clients: clients.map(({ id, name, isOnTeam }) => {
        const ownPost = { clientAccountId: id, isOnPost: true, isOnClientTeam: isOnTeam };
        return { id, name, canAskApproval: canAskApproval(viewer, ownPost) };
      }),
      can: { create: canCreate(viewer), publish: canPublish(viewer) },
    };
  }

  async teamOptions(
    agencyId: string,
    user: UserRow,
    clientId: string | undefined,
  ): Promise<ContentTeamOptions> {
    const viewer = await this.viewers.staff(agencyId, user);
    if (clientId) await this.checks.checkClient(agencyId, viewer, clientId);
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
    return this.getFor(agencyId, viewer, postId);
  }
  async getFor(agencyId: string, viewer: ContentViewer, postId: string) {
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
    const values = await this.checks.valuesFor(agencyId, viewer, input);
    const teammates = await this.checks.checkTeam(agencyId, input.clientId, input.teammates, []);
    const { id, isNew, announced } = await this.writes.create(
      agencyId,
      values,
      teammates,
      input.idempotencyKey,
      actor,
    );
    if (isNew) {
      const after = teamAccess({ createdBy: user.id, status: values.status }, idsOf(teammates));
      await this.assignments.assigned(
        agencyId,
        { id, title: values.title },
        { before: null, after },
        user,
      );
    }
    await this.goingLive.saved(agencyId, id, announced);
    return { id, isNew };
  }

  /** What a save would store, once the person may make it with these choices. */
  async prepareUpdate(agencyId: string, user: UserRow, postId: string, input: UpdatePost) {
    const viewer = await this.viewers.staff(agencyId, user);
    const record = await this.visible(agencyId, viewer, postId);
    const facts = factsOf(record);
    if (!canEditPost(viewer, facts)) throw new ForbiddenException("You can't edit this post");
    const values = await this.checks.valuesFor(agencyId, viewer, input);
    const already = record.teammates.map((mate) => mate.id);
    const teammates = canManagePost(viewer, facts)
      ? await this.checks.checkTeam(agencyId, input.clientId, input.teammates, already)
      : null;
    return { record, values, already, teammates };
  }

  async update(
    agencyId: string,
    user: UserRow,
    postId: string,
    input: UpdatePost,
    actor: Actor,
  ): Promise<Post> {
    const prepared = await this.prepareUpdate(agencyId, user, postId, input);
    const { record, values, already, teammates } = prepared;
    const outcome = await this.writes.update(agencyId, postId, input, values, teammates, actor);
    if (outcome === "gone") throw notFound();
    if (outcome === "stale") throw new ConflictException(STALE_POST);
    if (outcome === "client_locked") throw clientLocked();
    const { createdBy } = record.post;
    await this.assignments.assigned(
      agencyId,
      { id: postId, title: values.title },
      {
        before: teamAccess(record.post, already),
        after: teamAccess(
          { createdBy, status: values.status },
          teammates ? idsOf(teammates) : already,
        ),
      },
      user,
    );
    await this.goingLive.saved(agencyId, postId, outcome === "announced");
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
    await this.assignments.postGone(agencyId, postId);
    await this.storage.removeQuietly(keys);
  }

  /** The post, if the viewer may see it. Otherwise the same 404 as for one that isn't there. */
  async visible(agencyId: string, viewer: ContentViewer, postId: string): Promise<PostRecord> {
    if (!isUuid(postId)) throw notFound();
    const record = await this.posts.find(agencyId, viewer, postId);
    if (!record) throw notFound();
    return record;
  }
}

const idsOf = (team: readonly WantedTeammate[]) => team.map((mate) => mate.userId);

export const factsOf = (record: PostRecord) => ({
  ...record.post,
  isOnPost: record.isOnPost,
  isOnClientTeam: record.isOnClientTeam,
});
