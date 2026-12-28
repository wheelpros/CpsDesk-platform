import { Injectable } from "@nestjs/common";
import { toStoredImage } from "../../core/storage/image/stored-image";
import { ContentFilesService } from "./files/content-files.service";
import {
  CONTENT_IMAGE_MAX_BYTES,
  CONTENT_IMAGE_LIMIT,
  canSetContentStatus,
  needsEstimate,
  type CreatePost,
} from "@cpsdesk/contracts";
import {
  change,
  requireChange,
  type ChangeContext,
  type ChangeEffects,
} from "../mcp/changes/change";
import { OwnPartService } from "./posts/own-part/own-part.service";
import { PostsService } from "./posts/posts.service";
import { PostChecks } from "./posts/post-checks";
import { canCreate } from "./content-rules";

function picture(imageUrl?: string) {
  if (imageUrl === undefined) return;
  return { url: imageUrl, limit: CONTENT_IMAGE_MAX_BYTES, convert: toStoredImage };
}

const unplanned = { date: null, time: null };
/** A draft whatever its date: a connected app never schedules through these tools. */
const draftOf = ({ date, time }: Pick<CreatePost, "date" | "time">) => ({
  date,
  time,
  publishNow: false,
  keepDraft: true,
});
@Injectable()
export class ContentChanges {
  constructor(
    private readonly files: ContentFilesService,
    private readonly posts: PostsService,
    private readonly ownPart: OwnPartService,
    private readonly checks: PostChecks,
  ) {}
  tools() {
    return [
      change(
        "set_my_post_status",
        "Change your work status on an assigned post. Done needs every input you were given filled in first.",
        async ({ agency, user, actor }, { id, ...work }) => {
          const post = await this.posts.get(agency.id, user, id);
          requireChange(post.view === "staff" && post.can.setOwnStatus);
          const part = post.teammates.find((t) => t.id === user.id);
          requireChange(
            part && part.status !== work.status && canSetContentStatus(part, work.status),
          );
          if (needsEstimate(part, work.status)) requireChange(work.estimateMinutes);
          return {
            state: [post.version, post.teammates],
            names: { [post.id]: post.title },
            apply: async () => {
              await this.ownPart.set(agency.id, user, id, work, actor);
              return id;
            },
          };
        },
      ),
      change(
        "set_my_post_estimate",
        "Change your estimated minutes on an assigned post you have in progress.",
        async ({ agency, user, actor }, { id, estimateMinutes }) => {
          const post = await this.posts.get(agency.id, user, id);
          requireChange(post.view === "staff" && post.can.setOwnStatus);
          const part = post.teammates.find((t) => t.id === user.id);
          requireChange(part?.status === "in_progress" && part.estimateMinutes !== estimateMinutes);
          return {
            state: [post.version, post.teammates],
            names: { [post.id]: post.title },
            apply: async () => {
              await this.ownPart.setEstimate(agency.id, user, id, estimateMinutes, actor);
              return id;
            },
          };
        },
      ),
      change(
        "create_content_draft",
        "Create a content draft without scheduling or publishing.",
        async (ctx, { imageUrl, ...fields }) => {
          const input = { ...fields, ...draftOf(unplanned), idempotencyKey: ctx.key };
          const state = await this.check(ctx, input, []);
          return {
            state,
            image: picture(imageUrl),
            apply: async (effects) => {
              const post = await this.posts.create(ctx.agency.id, ctx.user, input, ctx.actor);
              return this.attach(ctx, post.id, effects);
            },
          };
        },
        (holds) => canCreate({ holds }),
      ),
      change(
        "update_content_draft",
        "Replace the fields of an unpublished content draft.",
        async (ctx, { id, imageUrl, ...fields }) => {
          const { agency, user, actor } = ctx;
          const post = await this.posts.get(agency.id, user, id);
          requireChange(post.view === "staff" && !post.published && post.can.edit);
          requireChange(!post.clientLocked || fields.clientId === (post.client?.id ?? null));
          if (imageUrl) requireChange(post.images.length < CONTENT_IMAGE_LIMIT);
          const input = { ...fields, ...draftOf(post), version: post.version };
          const already = post.teammates.map((t) => t.id);
          if (!post.can.manage) requireChange(!input.teammates.length);
          const state = await this.check(ctx, input, already);
          return {
            state: [post.version, post.teammates, state, ...(imageUrl ? [post.images] : [])],
            names: { [post.id]: post.title },
            image: picture(imageUrl),
            apply: async (effects) => {
              await this.posts.update(agency.id, user, id, input, actor);
              return this.attach(ctx, id, effects);
            },
          };
        },
      ),
    ];
  }
  private async attach(
    { agency, user, actor }: ChangeContext,
    id: string,
    { image, onRollback }: ChangeEffects,
  ) {
    if (image) await this.files.addImage(agency.id, user, id, image, actor, onRollback);
    return id;
  }

  private async check(
    { agency, user, holds }: ChangeContext,
    input: CreatePost,
    already: string[],
  ) {
    const viewer = { kind: "staff" as const, id: user.id, holds };
    const values = await this.checks.valuesFor(agency.id, viewer, input);
    await this.checks.checkTeam(agency.id, input.clientId, input.teammates, already);
    return values;
  }
}
