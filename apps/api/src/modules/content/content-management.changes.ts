import { Injectable } from "@nestjs/common";
import type { UpdatePost } from "@cpsdesk/contracts";
import type { Permission } from "@cpsdesk/permissions";
import { change, requireChange, type ChangeContext } from "../mcp/changes/change";
import { canPublish } from "./content-rules";
import { postInputOf } from "./posts/post-input";
import { PostsService } from "./posts/posts.service";

const publishes = (holds: ReadonlySet<Permission>) => canPublish({ holds });

/** What a publisher does to a post beyond drafting it. */
@Injectable()
export class ContentManagementChanges {
  constructor(private readonly posts: PostsService) {}

  tools() {
    return [
      change(
        "schedule_post",
        "Schedule a draft, or move a scheduled post, to a date and time in the agency's time zone. A time that has passed makes it live at once.",
        async (ctx, { id, date, time }) => {
          const post = await this.publishable(ctx, id);
          requireChange(post.stage !== "live");
          // A draft may already hold the time it is planned for.
          requireChange(!post.published || post.date !== date || post.time !== time);
          const { client, date: currentDate, time: currentTime } = post;
          return {
            state: post,
            names: { [id]: post.title },
            about: { client: client?.name ?? "All clients", currentDate, currentTime },
            apply: () => this.save(ctx, id, { ...postInputOf(post), date, time }),
          };
        },
        publishes,
      ),
      change(
        "update_published_post",
        "Edit a scheduled or live post. Leave out what stays the same; teammates replaces the whole list. Its date and time stay. An approved post whose content changes needs approval again.",
        async (ctx, { id, ...changes }) => {
          const post = await this.publishable(ctx, id);
          requireChange(post.published);
          const given = Object.entries(changes).filter(([, value]) => value !== undefined);
          requireChange(given.length);
          const current = postInputOf(post);
          const { clientId = current.clientId } = changes;
          requireChange(!post.clientLocked || clientId === current.clientId);
          const input: UpdatePost = { ...current, ...Object.fromEntries(given) };
          await this.posts.prepareUpdate(ctx.agency.id, ctx.user, id, input);
          const { title, caption, platform, link, notes, dueDate } = current;
          return {
            state: post,
            names: { [id]: post.title },
            about: {
              title,
              caption,
              platform,
              link,
              notes,
              dueDate,
              client: post.client?.name ?? "All clients",
              teammates: post.teammates.map((mate) => mate.name),
              approval: post.approval,
            },
            apply: () => this.save(ctx, id, input),
          };
        },
        publishes,
      ),
    ];
  }

  private async publishable({ agency, user }: ChangeContext, id: string) {
    const post = await this.posts.get(agency.id, user, id);
    requireChange(post.view === "staff" && post.can.publish && post.can.edit);
    return post;
  }

  private async save({ agency, user, actor }: ChangeContext, id: string, input: UpdatePost) {
    return (await this.posts.update(agency.id, user, id, input, actor)).id;
  }
}
