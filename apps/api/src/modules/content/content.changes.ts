import { Injectable } from "@nestjs/common";
import { canSetContentStatus, needsContentEstimate, type CreatePost } from "@cpsdesk/contracts";
import { change, requireChange, type ChangeContext } from "../mcp/changes/change";
import { PostsService } from "./posts/posts.service";
import { PostChecks } from "./posts/post-checks";
import { canCreate } from "./content-rules";

const unpublished = { publishNow: false, date: null, time: null };
@Injectable()
export class ContentChanges {
  constructor(
    private readonly posts: PostsService,
    private readonly checks: PostChecks,
  ) {}
  tools() {
    return [
      change(
        "set_my_post_status",
        "Change your work status on an assigned post.",
        async ({ agency, user, actor }, { id, ...work }) => {
          const post = await this.posts.get(agency.id, user, id);
          requireChange(post.view === "staff" && post.can.setOwnStatus);
          const part = post.teammates.find((t) => t.id === user.id);
          requireChange(
            part && part.status !== work.status && canSetContentStatus(part, work.status),
          );
          if (work.status === "in_progress" && needsContentEstimate(part))
            requireChange(work.estimateMinutes);
          return {
            state: [post.version, post.teammates],
            names: { [post.id]: post.title },
            apply: async () => {
              await this.posts.setOwn(agency.id, user, id, work, actor);
              return id;
            },
          };
        },
      ),
      change(
        "create_content_draft",
        "Create a content draft without scheduling or publishing.",
        async (ctx, fields) => {
          const input = { ...fields, ...unpublished, idempotencyKey: ctx.key };
          const state = await this.check(ctx, input, []);
          return {
            state,
            apply: async () =>
              (await this.posts.create(ctx.agency.id, ctx.user, input, ctx.actor)).id,
          };
        },
        (holds) => canCreate({ holds }),
      ),
      change(
        "update_content_draft",
        "Replace the fields of an unpublished content draft.",
        async (ctx, { id, ...fields }) => {
          const { agency, user, actor } = ctx;
          const post = await this.posts.get(agency.id, user, id);
          requireChange(post.view === "staff" && !post.published && post.can.edit);
          const input = { ...fields, ...unpublished, version: post.version };
          const already = post.teammates.map((t) => t.id);
          if (!post.can.manage) requireChange(!input.teammates.length);
          const state = await this.check(ctx, input, already);
          return {
            state: [post.version, post.teammates, state],
            names: { [post.id]: post.title },
            apply: async () => (await this.posts.update(agency.id, user, id, input, actor)).id,
          };
        },
      ),
    ];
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
